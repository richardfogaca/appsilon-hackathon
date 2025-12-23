/**
 * API Error Handling
 *
 * Error classes and handlers for the API.
 */

import type { ErrorCode, SSEEvent, APIErrorResponse } from '@/types';
import type { StreamHandler } from '../streaming/stream-handler';
import { CORS_HEADERS } from '../streaming/sse-encoder';

/**
 * Base API Error class
 */
export class APIError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number = 500,
    public readonly retryAfter?: number,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'APIError';
  }

  /**
   * Convert to API error response
   */
  toResponse(): APIErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
      },
    };
  }

  /**
   * Convert to SSE error event
   */
  toSSEEvent(): SSEEvent {
    return {
      type: 'error',
      error: {
        code: this.code,
        message: this.message,
        retryAfter: this.retryAfter,
      },
    };
  }
}

/**
 * Invalid request error
 */
export class InvalidRequestError extends APIError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('invalid_request', message, 400, undefined, details);
  }
}

/**
 * Unauthorized error
 */
export class UnauthorizedError extends APIError {
  constructor(message = 'Authentication required') {
    super('unauthorized', message, 401);
  }
}

/**
 * Rate limit exceeded error
 */
export class RateLimitError extends APIError {
  constructor(retryAfter: number) {
    super('rate_limit_exceeded', 'Too many requests', 429, retryAfter);
  }
}

/**
 * Context too long error
 */
export class ContextTooLongError extends APIError {
  constructor() {
    super('context_too_long', 'Dashboard context exceeds maximum size', 400);
  }
}

/**
 * Model error
 */
export class ModelError extends APIError {
  constructor(message: string) {
    super('model_error', message, 500);
  }
}

/**
 * Tool execution error
 */
export class ToolExecutionError extends APIError {
  constructor(toolName: string, message: string) {
    super('tool_execution_failed', `Tool ${toolName} failed: ${message}`, 500);
  }
}

/**
 * Timeout error
 */
export class TimeoutError extends APIError {
  constructor(operation: string) {
    super('timeout', `${operation} timed out`, 408);
  }
}

/**
 * Agent not found error
 */
export class AgentNotFoundError extends APIError {
  constructor(intent: string) {
    super('agent_not_found', `No agent found for intent: ${intent}`, 500);
  }
}

/**
 * Missing session error
 */
export class MissingSessionError extends APIError {
  constructor() {
    super('missing_session', 'X-Session-Id header is required', 400);
  }
}

/**
 * No active stream error
 */
export class NoActiveStreamError extends APIError {
  constructor() {
    super('no_active_stream', 'No active stream for this session', 400);
  }
}

/**
 * Unknown tool call error
 */
export class UnknownToolCallError extends APIError {
  constructor(toolCallId: string) {
    super('unknown_tool_call', `Tool call ${toolCallId} not found`, 404);
  }
}

/**
 * Internal error
 */
export class InternalError extends APIError {
  constructor(message = 'An unexpected error occurred') {
    super('internal_error', message, 500);
  }
}

/**
 * Convert any error to an APIError
 */
export function toAPIError(error: unknown): APIError {
  if (error instanceof APIError) {
    return error;
  }

  if (error instanceof Error) {
    return new InternalError(error.message);
  }

  return new InternalError('An unexpected error occurred');
}

/**
 * Create an error response
 */
export function createErrorResponse(error: APIError): Response {
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
  };

  if (error.retryAfter) {
    headers['Retry-After'] = String(error.retryAfter);
  }

  return new Response(JSON.stringify(error.toResponse()), {
    status: error.statusCode,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

/**
 * Write an error event to a stream
 */
export async function writeStreamError(
  streamHandler: StreamHandler,
  error: APIError
): Promise<void> {
  await streamHandler.writeEvent(error.toSSEEvent());
}
