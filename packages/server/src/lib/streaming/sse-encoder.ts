/**
 * SSE Encoder
 *
 * Utilities for encoding and parsing Server-Sent Events.
 */

import type { SSEEvent } from '@/types';

/**
 * Encode an SSE event to string format
 */
export function encodeSSEEvent(event: SSEEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

/**
 * Encode an SSE event to Uint8Array
 */
export function encodeSSEEventBytes(event: SSEEvent): Uint8Array {
  return new TextEncoder().encode(encodeSSEEvent(event));
}

/**
 * Parse an SSE event from string format
 */
export function parseSSEEvent(data: string): SSEEvent | null {
  const match = data.match(/^data:\s*(.+?)(?:\n\n|$)/s);

  if (!match) {
    return null;
  }

  try {
    return JSON.parse(match[1]) as SSEEvent;
  } catch {
    return null;
  }
}

/**
 * Common CORS headers for API responses
 * CORS_ORIGIN env var can restrict allowed origins in production
 */
export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Session-Id',
  'Access-Control-Expose-Headers': 'X-Session-Id, X-RateLimit-Limit, X-RateLimit-Remaining',
};

/**
 * Create SSE response headers
 */
export function createSSEHeaders(sessionId: string): HeadersInit {
  return {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Session-Id': sessionId,
    ...CORS_HEADERS,
  };
}
