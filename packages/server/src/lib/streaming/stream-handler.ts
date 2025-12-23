/**
 * Stream Handler
 *
 * Manages SSE streaming with tool call coordination.
 */

import type { SSEEvent } from '@/types';

/**
 * Stream Handler
 *
 * Handles writing SSE events and coordinating tool calls.
 */
export class StreamHandler {
  private encoder = new TextEncoder();
  private pendingToolCalls = new Map<
    string,
    { resolve: (result: unknown) => void; reject: (error: Error) => void }
  >();

  constructor(
    private writer: WritableStreamDefaultWriter<Uint8Array>,
    private sessionId: string
  ) {}

  /**
   * Write an SSE event to the stream
   */
  async writeEvent(event: SSEEvent): Promise<void> {
    const data = `data: ${JSON.stringify(event)}\n\n`;
    await this.writer.write(this.encoder.encode(data));
  }

  /**
   * Register a pending tool call and wait for its result
   */
  async waitForToolResult(
    toolCallId: string,
    timeout = 30000
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingToolCalls.delete(toolCallId);
        reject(new Error(`Tool call ${toolCallId} timed out`));
      }, timeout);

      this.pendingToolCalls.set(toolCallId, {
        resolve: (result) => {
          clearTimeout(timer);
          this.pendingToolCalls.delete(toolCallId);
          resolve(result);
        },
        reject: (error) => {
          clearTimeout(timer);
          this.pendingToolCalls.delete(toolCallId);
          reject(error);
        },
      });
    });
  }

  /**
   * Resolve a pending tool call with a result
   */
  resolveToolResult(toolCallId: string, result: unknown): boolean {
    const pending = this.pendingToolCalls.get(toolCallId);

    if (pending) {
      pending.resolve(result);
      return true;
    }

    return false;
  }

  /**
   * Close the stream
   */
  async close(): Promise<void> {
    await this.writer.close();
  }

  /**
   * Get the session ID
   */
  getSessionId(): string {
    return this.sessionId;
  }
}
