/**
 * Chat API Client
 *
 * HTTP client for communicating with the chat API server.
 * Handles message sending and tool result submission.
 */

import type { DashboardContext } from './types';

/**
 * Message format for API requests (simplified)
 */
export interface ApiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatApiClientOptions {
  apiUrl: string;
}

export interface SendMessageParams {
  sessionId: string;
  messages: ApiMessage[];
  dashboardContext?: DashboardContext;
}

export interface SendToolResultParams {
  sessionId: string;
  toolCallId: string;
  result: unknown;
}

export interface ChatApiClient {
  sendMessage(params: SendMessageParams): Promise<Response>;
  sendToolResult(params: SendToolResultParams): Promise<Response>;
}

/**
 * Create a chat API client
 *
 * @param options - Client configuration
 * @returns Chat API client instance
 */
export function createChatApiClient(options: ChatApiClientOptions): ChatApiClient {
  const { apiUrl } = options;

  async function sendMessage(params: SendMessageParams): Promise<Response> {
    const { sessionId, messages, dashboardContext } = params;

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': sessionId,
      },
      body: JSON.stringify({
        messages,
        ...(dashboardContext && { dashboardContext }),
      }),
    });

    if (!response.ok) {
      throw new Error(`Chat API request failed: ${response.status}`);
    }

    return response;
  }

  async function sendToolResult(params: SendToolResultParams): Promise<Response> {
    const { sessionId, toolCallId, result } = params;

    const response = await fetch(`${apiUrl}/tool-result`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': sessionId,
      },
      body: JSON.stringify({
        toolCallId,
        result,
      }),
    });

    if (!response.ok) {
      throw new Error(`Tool result request failed: ${response.status}`);
    }

    return response;
  }

  return {
    sendMessage,
    sendToolResult,
  };
}
