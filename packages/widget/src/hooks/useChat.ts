/**
 * useChat Hook
 *
 * Main hook for chat functionality. Orchestrates session, API, SSE streaming,
 * and tool execution.
 */

import { useState, useCallback, useMemo, useRef } from 'react';
import type { DashboardBridge } from '@shiny-ai/bridge';
import { useSession } from './useSession';
import { useToolExecution } from './useToolExecution';
import { createChatApiClient, type ChatApiClient } from '../lib/api-client';
import { parseSSEEvent } from '../lib/sse-parser';
import { executeToolCall } from '../lib/tool-executor';
import type { DashboardContext, MessageContent, ImageAttachment, TourPlan } from '../lib/types';

export type AudioState = 'generating' | 'ready' | 'playing' | 'paused' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  audioState?: AudioState;
  audioUrl?: string;
  image?: ImageAttachment;
}

export interface UseChatOptions {
  apiUrl: string;
  bridge?: DashboardBridge;
  getDashboardContext?: () => Promise<DashboardContext> | DashboardContext;
  onTourPlan?: (plan: TourPlan) => void;
}

export interface UseChatReturn {
  messages: ChatMessage[];
  isStreaming: boolean;
  streamingContent: string;
  error: string | null;
  pendingTools: string[];
  sendMessage: (content: MessageContent) => Promise<void>;
  addLocalMessage: (content: string, role?: 'user' | 'assistant') => void;
  clearMessages: () => void;
  regenerateSession: () => void;
  updateMessageAudio: (messageId: string, audioState: AudioState, audioUrl?: string) => void;
}

function generateId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Main chat hook that orchestrates all chat functionality.
 *
 * @param options - Chat configuration
 * @returns Chat state and actions
 *
 * @example
 * ```tsx
 * function ChatWidget() {
 *   const { messages, isStreaming, sendMessage } = useChat({
 *     apiUrl: '/api/chat',
 *   });
 *
 *   return (
 *     <div>
 *       {messages.map(msg => <MessageItem key={msg.id} message={msg} />)}
 *       <InputArea onSend={sendMessage} disabled={isStreaming} />
 *     </div>
 *   );
 * }
 * ```
 */
export function useChat(options: UseChatOptions): UseChatReturn {
  const { apiUrl, bridge, getDashboardContext, onTourPlan } = options;

  const { sessionId, regenerate: regenerateSession } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState<string | null>(null);

  const accumulatedTextRef = useRef('');

  const apiClient = useMemo<ChatApiClient>(
    () => createChatApiClient({ apiUrl }),
    [apiUrl]
  );

  const { pendingTools } = useToolExecution({
    apiUrl,
    sessionId,
  });

  const sendMessage = useCallback(
    async (content: MessageContent) => {
      setError(null);
      setIsStreaming(true);
      accumulatedTextRef.current = '';
      setStreamingContent('');

      // Add user message
      const userMessage: ChatMessage = {
        id: generateId(),
        role: 'user',
        content: content.text,
        timestamp: Date.now(),
        image: content.image,
      };
      setMessages((prev) => [...prev, userMessage]);

      // Allow React to render the thinking indicator before making the API call
      // Use a small delay to ensure the thinking indicator is visible
      // await new Promise((resolve) => setTimeout(resolve, 50));

      try {
        // Get dashboard context if available
        let dashboardContext: DashboardContext | undefined;
        if (getDashboardContext) {
          try {
            dashboardContext = await getDashboardContext();
          } catch {
            // Continue without context if it fails
          }
        }

        // Build message list for API
        const apiMessages = [...messages, userMessage].map((m) => ({
          role: m.role,
          content: m.content,
          image: m.image,
        }));

        // Send to API
        const response = await apiClient.sendMessage({
          sessionId,
          messages: apiMessages,
          dashboardContext,
        });

        // Process the SSE stream
        if (response.body) {
          const decoder = new TextDecoder();
          const reader = response.body.getReader();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const eventBlocks = buffer.split('\n\n');
            buffer = eventBlocks.pop() || '';

            for (const block of eventBlocks) {
              const event = parseSSEEvent(block);
              if (!event) continue;

              if (event.type === 'text-delta') {
                accumulatedTextRef.current += event.textDelta;
                setStreamingContent(accumulatedTextRef.current);
              } else if (event.type === 'tool-call' && bridge) {
                // Execute tool call via bridge and send result back to server
                const toolCallId = event.toolCallId;
                const toolName = event.toolName;
                const args = event.args as Record<string, unknown>;

                executeToolCall(bridge, { toolName, args })
                  .then(async (result) => {
                    // Send result back to server to unblock AI
                    try {
                      await apiClient.sendToolResult({
                        sessionId,
                        toolCallId,
                        result,
                      });
                    } catch (sendError) {
                      console.error('[useChat] Failed to send tool result:', sendError);
                    }
                  })
                  .catch((toolError) => {
                    console.error('[useChat] Tool execution failed:', toolName, toolError);

                    // Send error result to unblock server
                    apiClient.sendToolResult({
                      sessionId,
                      toolCallId,
                      result: { success: false, error: toolError.message },
                    }).catch(() => {});
                  });
              } else if (event.type === 'tour-plan') {
                // Handle tour plan event
                if (onTourPlan) {
                  onTourPlan(event.plan);
                }
              } else if (event.type === 'error') {
                setError(event.error.message);
              }
            }
          }
        }

        // Add assistant message after streaming completes
        // We delay this with RAF to ensure the streaming preview renders first
        const finalContent = accumulatedTextRef.current;
        requestAnimationFrame(() => {
          if (finalContent) {
            const assistantMessage: ChatMessage = {
              id: generateId(),
              role: 'assistant',
              content: finalContent,
              timestamp: Date.now(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
          }
          setIsStreaming(false);
        });
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
        setError(errorMessage);
        setIsStreaming(false);
      }
    },
    [messages, sessionId, apiClient, getDashboardContext, bridge]
  );

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    accumulatedTextRef.current = '';
  }, []);

  const addLocalMessage = useCallback(
    (content: string, role: 'user' | 'assistant' = 'assistant') => {
      const message: ChatMessage = {
        id: generateId(),
        role,
        content,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, message]);
    },
    []
  );

  const updateMessageAudio = useCallback(
    (messageId: string, audioState: AudioState, audioUrl?: string) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId
            ? { ...msg, audioState, ...(audioUrl !== undefined && { audioUrl }) }
            : msg
        )
      );
    },
    []
  );

  return {
    messages,
    isStreaming,
    streamingContent,
    error,
    pendingTools,
    sendMessage,
    addLocalMessage,
    clearMessages,
    regenerateSession,
    updateMessageAudio,
  };
}
