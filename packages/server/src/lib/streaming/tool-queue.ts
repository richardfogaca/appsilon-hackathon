/**
 * Tool Call Queue
 *
 * Queue for client-side tool calls that need to be streamed.
 */

/**
 * Queued tool call
 */
export interface QueuedToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  timestamp: number;
}

/**
 * Tool Call Queue
 *
 * Collects tool calls that need to be streamed to the client.
 */
export class ToolCallQueue {
  private queue: QueuedToolCall[] = [];
  private idCounter = 0;

  /**
   * Add a tool call to the queue
   */
  add(name: string, args: Record<string, unknown>): QueuedToolCall {
    const call: QueuedToolCall = {
      id: `tc-${Date.now()}-${this.idCounter++}`,
      name,
      args,
      timestamp: Date.now(),
    };

    this.queue.push(call);
    return call;
  }

  /**
   * Drain all calls from the queue
   */
  drain(): QueuedToolCall[] {
    const calls = [...this.queue];
    this.queue = [];
    return calls;
  }

  /**
   * Peek at the queue without draining
   */
  peek(): QueuedToolCall[] {
    return [...this.queue];
  }

  /**
   * Get the number of queued calls
   */
  get size(): number {
    return this.queue.length;
  }

  /**
   * Clear the queue
   */
  clear(): void {
    this.queue = [];
  }
}
