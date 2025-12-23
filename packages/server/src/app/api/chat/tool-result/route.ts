/**
 * POST /api/chat/tool-result
 *
 * Endpoint for receiving tool execution results from the client.
 */

import { NextRequest } from 'next/server';
import { toolResultRequestSchema } from '@/lib/validation/schemas';
import { sharedSessionManager } from '@/lib/session/manager';
import {
  InvalidRequestError,
  MissingSessionError,
  NoActiveStreamError,
  UnknownToolCallError,
  toAPIError,
  createErrorResponse,
} from '@/lib/errors';
import { CORS_HEADERS } from '@/lib/streaming/sse-encoder';

// Use shared session manager singleton (same as chat route)

export async function POST(request: NextRequest) {
  try {
    // Require session ID
    const sessionId = request.headers.get('x-session-id');
    console.log('[tool-result] Received request, sessionId:', sessionId);
    if (!sessionId) {
      throw new MissingSessionError();
    }

    // Get session
    console.log('[tool-result] Session manager instance:', sharedSessionManager.size, 'sessions');
    const session = sharedSessionManager.get(sessionId);
    console.log('[tool-result] Session found:', Boolean(session));
    if (!session) {
      throw new NoActiveStreamError();
    }

    // Check for active stream
    console.log('[tool-result] Active stream handler:', Boolean(session.activeStreamHandler));
    if (!session.activeStreamHandler) {
      throw new NoActiveStreamError();
    }

    // Parse and validate request
    let body: unknown;
    try {
      body = await request.json();
      console.log('[tool-result] Request body:', JSON.stringify(body));
    } catch {
      throw new InvalidRequestError('Invalid JSON in request body');
    }

    const parseResult = toolResultRequestSchema.safeParse(body);
    if (!parseResult.success) {
      throw new InvalidRequestError('Invalid request', {
        errors: parseResult.error.flatten().fieldErrors,
      });
    }

    const { toolCallId, result } = parseResult.data;
    console.log('[tool-result] Resolving toolCallId:', toolCallId);

    // Resolve the tool call
    const resolved = session.activeStreamHandler.resolveToolResult(toolCallId, result);
    console.log('[tool-result] Resolved:', resolved);

    if (!resolved) {
      throw new UnknownToolCallError(toolCallId);
    }

    // Update session activity
    session.lastActivity = Date.now();

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
      },
    });
  } catch (error) {
    const apiError = toAPIError(error);
    return createErrorResponse(apiError);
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
