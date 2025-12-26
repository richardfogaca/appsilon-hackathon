/**
 * POST /api/chat
 *
 * Main chat endpoint that orchestrates AI agents.
 */

import { NextRequest } from 'next/server';
import { chatRequestSchema } from '@/lib/validation/schemas';
import { orchestrate, buildSpecialistPrompt, supportsTools, supportsStreaming } from '@/lib/agents/orchestrator';
import { tourAgent } from '@shiny-ai/agents';
import { createServerBridge, type ServerBridge } from '@/lib/agents/context-builder';
import { sharedSessionManager } from '@/lib/session/manager';
import { RateLimiter } from '@/lib/session/rate-limiter';
import { StreamHandler } from '@/lib/streaming/stream-handler';
import { ToolCallQueue } from '@/lib/streaming/tool-queue';
import { createSSEHeaders, CORS_HEADERS } from '@/lib/streaming/sse-encoder';
import {
  InvalidRequestError,
  RateLimitError,
  toAPIError,
  createErrorResponse,
  writeStreamError,
} from '@/lib/errors';
import { extractTextContent, type MessageContentPart, type DashboardContext } from '@/types';
import { type MessageContent } from '@shiny-ai/agents';

// Use shared session manager singleton
const rateLimiter = new RateLimiter({ requestsPerMinute: 20 });

export async function POST(request: NextRequest) {
  // Get or generate session ID
  const sessionId = request.headers.get('x-session-id') ?? crypto.randomUUID();

  try {
    // Rate limiting
    if (!rateLimiter.allow(sessionId)) {
      const retryAfter = Math.ceil(
        ((rateLimiter.getResetTime(sessionId) ?? Date.now()) - Date.now()) / 1000
      );
      throw new RateLimitError(Math.max(1, retryAfter));
    }

    // Parse and validate request
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new InvalidRequestError('Invalid JSON in request body');
    }

    const parseResult = chatRequestSchema.safeParse(body);
    if (!parseResult.success) {
      throw new InvalidRequestError('Invalid request', {
        errors: parseResult.error.flatten().fieldErrors,
      });
    }

    const { messages, config } = parseResult.data;

    // Use provided dashboardContext or create a default one
    const dashboardContext = parseResult.data.dashboardContext ?? {
      currentPage: 'unknown',
      visibleComponents: [],
      activeFilters: [],
    };

    // Get the last user message
    const lastMessage = messages.filter((m) => m.role === 'user').pop();
    if (!lastMessage) {
      throw new InvalidRequestError('No user message found');
    }

    // Get or create session
    console.log('[chat] Creating session with ID:', sessionId);
    console.log('[chat] Session manager instance:', sharedSessionManager.size, 'sessions');
    const session = sharedSessionManager.getOrCreate(sessionId);
    session.lastActivity = Date.now();

    // Store messages in session for conversation history
    session.messages = messages;
    console.log('[chat] Session created, total sessions:', sharedSessionManager.size);
    console.log('[chat] Message history:', session.messages.length, 'messages');

    // Create streaming response
    const { readable, writable } = new TransformStream<Uint8Array>();
    const writer = writable.getWriter();
    const streamHandler = new StreamHandler(writer, sessionId);

    // Store stream handler in session for tool-result endpoint
    session.activeStreamHandler = streamHandler;

    // Create tool call queue and bridge (with streamHandler for bidirectional tools)
    const toolCallQueue = new ToolCallQueue();
    const bridge = createServerBridge(dashboardContext, toolCallQueue, streamHandler);

    // Run orchestration in background
    // Extract text for classification, but keep full content for LLM
    const userText = extractTextContent(lastMessage.content);
    const userContent = lastMessage.content;

    runChat(
      userText,
      userContent,
      messages,
      dashboardContext,
      bridge,
      streamHandler,
      toolCallQueue,
      session
    ).catch((error) => {
      // Log error but don't throw - stream is already created
      console.error('Chat error:', error);
    });

    // Return streaming response
    return new Response(readable, {
      headers: {
        ...createSSEHeaders(sessionId),
        'X-RateLimit-Limit': '20',
        'X-RateLimit-Remaining': String(rateLimiter.getRemainingRequests(sessionId)),
      },
    });
  } catch (error) {
    const apiError = toAPIError(error);
    return createErrorResponse(apiError);
  }
}

/**
 * Check if message content contains images
 */
function hasImages(content: MessageContent): boolean {
  return Array.isArray(content) && content.some((part) => part.type === 'image_url');
}

/**
 * Build multimodal prompt combining context and user content
 * If user content has images, returns multimodal array. Otherwise returns string.
 */
function buildMultimodalPrompt(
  contextPrompt: string,
  userContent: MessageContent
): MessageContent {
  // If userContent is a string, return combined string
  if (typeof userContent === 'string') {
    return `${contextPrompt}\n\nUser: ${userContent}`;
  }

  // If userContent is multimodal array, build multimodal prompt
  // Start with context as text, then add user's multimodal content
  const parts: MessageContentPart[] = [
    { type: 'text', text: `${contextPrompt}\n\nUser: ` },
  ];

  // Add all user content parts (text and images)
  for (const part of userContent) {
    if (part.type === 'text') {
      parts.push({ type: 'text', text: part.text });
    } else if (part.type === 'image_url') {
      parts.push({ type: 'image_url', image_url: { url: part.image_url.url } });
    }
  }

  return parts;
}

/**
 * Run the chat orchestration and stream response
 */
async function runChat(
  userMessage: string,
  userContent: MessageContent,
  messages: Array<{ role: string; content: string | Array<{ type: string; text?: string; image_url?: { url: string } }> }>,
  dashboardContext: Parameters<typeof orchestrate>[2],
  bridge: ServerBridge,
  streamHandler: StreamHandler,
  toolCallQueue: ToolCallQueue,
  session: { activeStreamHandler: StreamHandler | null }
): Promise<void> {
  try {
    // Orchestrate - classify intent and get specialist agent
    // Add indicator if user attached an image (routes directly to explain agent)
    const contextWithImageInfo: DashboardContext = {
      ...dashboardContext,
      currentPage: dashboardContext?.currentPage ?? 'unknown',
      visibleComponents: dashboardContext?.visibleComponents ?? [],
      activeFilters: dashboardContext?.activeFilters ?? [],
      userAttachedImage: hasImages(userContent),
    };
    const result = await orchestrate(userMessage, messages, contextWithImageInfo);

    // Handle clarification request
    if (result.requiresClarification) {
      await streamHandler.writeEvent({
        type: 'text-delta',
        textDelta: result.clarificationMessage ?? 'Could you please clarify your request?',
      });
      await streamHandler.writeEvent({
        type: 'finish',
        finishReason: 'stop',
      });
      return;
    }

    // Special handling for tour intent
    if (result.classification.intent === 'tour') {
      console.log('[chat] Tour intent detected, generating tour plan...');
      // Generate tour plan using TourAgent
      const tourPlan = await tourAgent.generateTourPlan(
        userContent,
        bridge as unknown as import('@shiny-ai/bridge').DashboardBridge
      );
      console.log('[chat] Tour plan generated:', JSON.stringify(tourPlan).slice(0, 200));

      // Send tour-plan event
      await streamHandler.writeEvent({
        type: 'tour-plan',
        plan: tourPlan,
      });
      console.log('[chat] Tour plan event sent');

      // Send a text response to the chat
      await streamHandler.writeEvent({
        type: 'text-delta',
        textDelta: `I've started a guided tour for you! Follow the tour window at the bottom of the screen. Use the Next button to progress through each step, or click Exit Tour to stop at any time.`,
      });

      // Send finish event
      await streamHandler.writeEvent({
        type: 'finish',
        finishReason: 'stop',
      });
      console.log('[chat] Finish event sent');
      return;
    }

    // Get the agent
    const agent = result.agent;
    if (!agent) {
      await streamHandler.writeEvent({
        type: 'text-delta',
        textDelta: 'I could not find an appropriate handler for your request.',
      });
      await streamHandler.writeEvent({
        type: 'finish',
        finishReason: 'stop',
      });
      return;
    }

    // Build context prompt with conversation history
    const contextPrompt = buildSpecialistPrompt(
      userMessage,
      result.classification,
      dashboardContext,
      messages
    );

    // Build full prompt - multimodal if user sent images, string otherwise
    const fullPrompt = buildMultimodalPrompt(contextPrompt, userContent);

    // For tool-capable agents, use blocking generateWithTools to keep stream open
    // for client-side tool execution round-trip. streamText() with maxSteps
    // executes tools server-side which is incompatible with our client bridge.
    if (supportsTools(agent)) {
      const response = await agent.generateWithTools(
        fullPrompt,
        bridge as unknown as import('@shiny-ai/bridge').DashboardBridge
      );
      if (response.text) {
        await streamHandler.writeEvent({
          type: 'text-delta',
          textDelta: response.text,
        });
      }
    } else if (supportsStreaming(agent)) {
      // For non-tool agents (explainAgent), use real-time streaming
      for await (const chunk of agent.stream(fullPrompt)) {
        await streamHandler.writeEvent({
          type: 'text-delta',
          textDelta: chunk,
        });
      }
    } else {
      // Fallback: blocking basic generation
      const response = await agent.generate(fullPrompt);
      if (response.text) {
        await streamHandler.writeEvent({
          type: 'text-delta',
          textDelta: response.text,
        });
      }
    }

    // Drain any queued tool calls (from client-side tool execution)
    const toolCalls = toolCallQueue.drain();
    for (const call of toolCalls) {
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId: call.id,
        toolName: call.name,
        args: call.args,
      });
    }

    // Send finish event
    await streamHandler.writeEvent({
      type: 'finish',
      finishReason: 'stop',
    });
  } catch (error) {
    const apiError = toAPIError(error);
    await writeStreamError(streamHandler, apiError);
  } finally {
    await streamHandler.close();
    session.activeStreamHandler = null;
  }
}

/**
 * OPTIONS handler for CORS preflight requests
 */
export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
