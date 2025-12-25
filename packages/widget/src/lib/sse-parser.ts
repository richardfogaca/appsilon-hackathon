/**
 * SSE Parser
 *
 * Parses Server-Sent Events from the streaming API response.
 */

import type { SSEEvent } from './types';

/**
 * Parse a single SSE line (e.g., "data: {...}")
 *
 * @param line - The SSE line to parse
 * @returns The parsed event data or null if invalid
 */
export function parseSSELine(line: string): SSEEvent | null {
  if (!line.startsWith('data: ')) {
    return null;
  }

  const jsonStr = line.slice(6); // Remove "data: " prefix

  try {
    return JSON.parse(jsonStr) as SSEEvent;
  } catch {
    return null;
  }
}

/**
 * Parse an SSE event block (may contain multiple lines)
 *
 * SSE format:
 * ```
 * event: message
 * data: {"type":"text-delta","textDelta":"Hello"}
 *
 * ```
 *
 * @param eventBlock - The SSE event block to parse
 * @returns The parsed event or null if invalid
 */
export function parseSSEEvent(eventBlock: string): SSEEvent | null {
  const trimmed = eventBlock.trim();
  if (!trimmed) {
    return null;
  }

  // Split by newlines and find the data line
  const lines = trimmed.split('\n');

  for (const line of lines) {
    const event = parseSSELine(line);
    if (event) {
      return event;
    }
  }

  return null;
}

/**
 * Type guard for text-delta events
 */
export function isTextDeltaEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'text-delta' }> {
  return event.type === 'text-delta';
}

/**
 * Type guard for tool-call events
 */
export function isToolCallEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'tool-call' }> {
  return event.type === 'tool-call';
}

/**
 * Type guard for tool-result events
 */
export function isToolResultEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'tool-result' }> {
  return event.type === 'tool-result';
}

/**
 * Type guard for finish events
 */
export function isFinishEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'finish' }> {
  return event.type === 'finish';
}

/**
 * Type guard for error events
 */
export function isErrorEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'error' }> {
  return event.type === 'error';
}

/**
 * Type guard for tour-plan events
 */
export function isTourPlanEvent(event: SSEEvent): event is Extract<SSEEvent, { type: 'tour-plan' }> {
  return event.type === 'tour-plan';
}
