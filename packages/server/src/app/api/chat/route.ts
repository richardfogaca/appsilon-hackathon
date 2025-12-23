/**
 * POST /api/chat
 *
 * Main chat endpoint that orchestrates AI agents.
 */

import { NextRequest } from 'next/server';
import { chatRequestSchema } from '@/lib/validation/schemas';
import { orchestrate, buildSpecialistPrompt, supportsTools } from '@/lib/agents/orchestrator';
import { createServerBridge, type ServerBridge } from '@/lib/agents/context-builder';
import { sharedSessionManager } from '@/lib/session/manager';
import { RateLimiter } from '@/lib/session/rate-limiter';
import { StreamHandler } from '@/lib/streaming/stream-handler';
import { ToolCallQueue } from '@/lib/streaming/tool-queue';
import { createSSEHeaders, CORS_HEADERS } from '@/lib/streaming/sse-encoder';
import {
  InvalidRequestError,
  RateLimitError,
  MissingSessionError,
  toAPIError,
  createErrorResponse,
  writeStreamError,
} from '@/lib/errors';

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
    runChat(
      lastMessage.content,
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
 * Run the chat orchestration and stream response
 */
async function runChat(
  userMessage: string,
  messages: { role: string; content: string }[],
  dashboardContext: Parameters<typeof orchestrate>[2],
  bridge: ServerBridge,
  streamHandler: StreamHandler,
  toolCallQueue: ToolCallQueue,
  session: { activeStreamHandler: StreamHandler | null }
): Promise<void> {
  try {
    // Orchestrate - classify intent and get specialist agent
    // Pass message history for context-aware classification
    const result = await orchestrate(userMessage, messages, dashboardContext);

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

    const fullPrompt = `${contextPrompt}\n\nUser: ${userMessage}`;
    let responseText: string;

    // Use generateWithTools if agent supports it, otherwise fall back to generate
    if (supportsTools(agent)) {
      // Generate with tools - AI SDK handles multi-turn automatically
      // Cast bridge to DashboardBridge (ServerBridge implements the same interface)
      const response = await agent.generateWithTools(
        fullPrompt,
        bridge as unknown as import('@shiny-ai/bridge').DashboardBridge
      );
      responseText = response.text;
    } else {
      // Fall back to basic generation
      const response = await agent.generate(fullPrompt);
      responseText = response.text;
    }

    // Stream the response text
    if (responseText) {
      // Split into chunks for more natural streaming
      const chunks = splitIntoChunks(responseText, 20);
      for (const chunk of chunks) {
        await streamHandler.writeEvent({
          type: 'text-delta',
          textDelta: chunk,
        });
        // Small delay for natural feel
        await new Promise((resolve) => setTimeout(resolve, 10));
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
 * Split text into chunks for streaming
 */
function splitIntoChunks(text: string, maxWords: number): string[] {
  const words = text.split(/(\s+)/);
  const chunks: string[] = [];
  let current = '';
  let wordCount = 0;

  for (const word of words) {
    current += word;
    if (!/^\s+$/.test(word)) {
      wordCount++;
    }

    if (wordCount >= maxWords) {
      chunks.push(current);
      current = '';
      wordCount = 0;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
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
