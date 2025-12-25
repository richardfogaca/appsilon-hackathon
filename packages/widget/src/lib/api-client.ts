/**
 * Chat API Client
 *
 * HTTP client for communicating with the chat API server.
 * Handles message sending and tool result submission.
 */

import type { DashboardContext, ImageAttachment, MessageContentPart } from './types';

/**
 * Message format for API requests
 */
export interface ApiMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: ImageAttachment;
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

    // Convert messages to API format, using content array when image is present
    const apiMessages = messages.map((m) => {
      if (m.image) {
        // Build content array for multimodal messages
        const content: MessageContentPart[] = [];
        if (m.content) {
          content.push({ type: 'text', text: m.content });
        }
        content.push({
          type: 'image_url',
          image_url: { url: `data:${m.image.mimeType};base64,${m.image.base64}` },
        });
        return { role: m.role, content };
      }
      // Plain text message
      return { role: m.role, content: m.content };
    });

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Id': sessionId,
      },
      body: JSON.stringify({
        messages: apiMessages,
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
