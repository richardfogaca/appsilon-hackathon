/**
 * Streaming Infrastructure Tests
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { encodeSSEEvent, parseSSEEvent } from '../../src/lib/streaming/sse-encoder';
import { ToolCallQueue } from '../../src/lib/streaming/tool-queue';
import { StreamHandler } from '../../src/lib/streaming/stream-handler';
import type { SSEEvent } from '../../src/types';

describe('SSE Encoder', () => {
  describe('encodeSSEEvent', () => {
    it('encodes text-delta event', () => {
      const event: SSEEvent = { type: 'text-delta', textDelta: 'Hello' };
      const encoded = encodeSSEEvent(event);

      expect(encoded).toBe('data: {"type":"text-delta","textDelta":"Hello"}\n\n');
    });

    it('encodes tool-call event', () => {
      const event: SSEEvent = {
        type: 'tool-call',
        toolCallId: 'tc-1',
        toolName: 'highlightElement',
        args: { selector: '#chart' },
      };
      const encoded = encodeSSEEvent(event);

      expect(encoded).toContain('"type":"tool-call"');
      expect(encoded).toContain('"toolCallId":"tc-1"');
      expect(encoded).toContain('"toolName":"highlightElement"');
      expect(encoded.endsWith('\n\n')).toBe(true);
    });

    it('encodes finish event', () => {
      const event: SSEEvent = {
        type: 'finish',
        finishReason: 'stop',
        usage: { promptTokens: 100, completionTokens: 50 },
      };
      const encoded = encodeSSEEvent(event);

      expect(encoded).toContain('"type":"finish"');
      expect(encoded).toContain('"finishReason":"stop"');
    });

    it('encodes error event', () => {
      const event: SSEEvent = {
        type: 'error',
        error: { code: 'rate_limit_exceeded', message: 'Too many requests' },
      };
      const encoded = encodeSSEEvent(event);

      expect(encoded).toContain('"type":"error"');
      expect(encoded).toContain('"code":"rate_limit_exceeded"');
    });
  });

  describe('parseSSEEvent', () => {
    it('parses text-delta event', () => {
      const data = 'data: {"type":"text-delta","textDelta":"Hello"}\n\n';
      const event = parseSSEEvent(data);

      expect(event).toEqual({ type: 'text-delta', textDelta: 'Hello' });
    });

    it('parses multi-line data correctly', () => {
      const multiLineData = 'data: {"type":"text-delta","textDelta":"Line 1\\nLine 2"}\n\n';
      const event = parseSSEEvent(multiLineData);

      expect(event).toEqual({ type: 'text-delta', textDelta: 'Line 1\nLine 2' });
    });

    it('returns null for invalid data', () => {
      const event = parseSSEEvent('not valid sse');

      expect(event).toBeNull();
    });
  });
});

describe('ToolCallQueue', () => {
  let queue: ToolCallQueue;

  beforeEach(() => {
    queue = new ToolCallQueue();
  });

  describe('add', () => {
    it('adds a tool call to the queue', () => {
      queue.add('highlightElement', { selector: '#chart' });

      expect(queue.size).toBe(1);
    });

    it('generates unique IDs for each call', () => {
      queue.add('highlightElement', { selector: '#chart1' });
      queue.add('highlightElement', { selector: '#chart2' });

      const calls = queue.drain();
      expect(calls[0].id).not.toBe(calls[1].id);
    });
  });

  describe('drain', () => {
    it('returns all queued calls and clears queue', () => {
      queue.add('highlightElement', { selector: '#chart' });
      queue.add('navigateTo', { path: '/dashboard' });

      const calls = queue.drain();

      expect(calls).toHaveLength(2);
      expect(calls[0].name).toBe('highlightElement');
      expect(calls[1].name).toBe('navigateTo');
      expect(queue.size).toBe(0);
    });

    it('returns empty array when queue is empty', () => {
      const calls = queue.drain();

      expect(calls).toEqual([]);
    });
  });

  describe('peek', () => {
    it('returns calls without draining', () => {
      queue.add('highlightElement', { selector: '#chart' });

      const calls = queue.peek();

      expect(calls).toHaveLength(1);
      expect(queue.size).toBe(1);
    });
  });
});

describe('StreamHandler', () => {
  let handler: StreamHandler;
  let writtenData: Uint8Array[];
  let mockWriter: WritableStreamDefaultWriter<Uint8Array>;

  beforeEach(() => {
    writtenData = [];
    mockWriter = {
      write: vi.fn(async (chunk: Uint8Array) => {
        writtenData.push(chunk);
      }),
      close: vi.fn(),
      ready: Promise.resolve(undefined),
      closed: Promise.resolve(undefined),
      desiredSize: 1,
      releaseLock: vi.fn(),
      abort: vi.fn(),
    } as unknown as WritableStreamDefaultWriter<Uint8Array>;

    handler = new StreamHandler(mockWriter, 'session-1');
  });

  describe('writeEvent', () => {
    it('writes SSE formatted event', async () => {
      await handler.writeEvent({ type: 'text-delta', textDelta: 'Hello' });

      expect(mockWriter.write).toHaveBeenCalledTimes(1);
      const written = new TextDecoder().decode(writtenData[0]);
      expect(written).toContain('data:');
      expect(written).toContain('text-delta');
    });
  });

  describe('resolveToolResult', () => {
    it('resolves pending tool call', async () => {
      const resultPromise = handler.waitForToolResult('tc-1', 5000);

      handler.resolveToolResult('tc-1', { success: true });

      const result = await resultPromise;
      expect(result).toEqual({ success: true });
    });

    it('returns false for unknown tool call', () => {
      const resolved = handler.resolveToolResult('unknown', { success: true });

      expect(resolved).toBe(false);
    });
  });

  describe('waitForToolResult', () => {
    it('times out after specified duration', async () => {
      vi.useFakeTimers();

      const resultPromise = handler.waitForToolResult('tc-1', 1000);

      vi.advanceTimersByTime(1001);

      await expect(resultPromise).rejects.toThrow('timed out');

      vi.useRealTimers();
    });
  });

  describe('getSessionId', () => {
    it('returns the session ID', () => {
      expect(handler.getSessionId()).toBe('session-1');
    });
  });
});
