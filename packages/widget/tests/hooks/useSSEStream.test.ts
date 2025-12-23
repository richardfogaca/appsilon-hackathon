import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useSSEStream } from '@/hooks/useSSEStream';
import type { SSEEvent } from '@/lib/types';

function createMockStream(events: SSEEvent[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let index = 0;

  return new ReadableStream({
    pull(controller) {
      if (index < events.length) {
        const event = events[index];
        const sseData = `data: ${JSON.stringify(event)}\n\n`;
        controller.enqueue(encoder.encode(sseData));
        index++;
      } else {
        controller.close();
      }
    },
  });
}

describe('useSSEStream', () => {
  describe('initial state', () => {
    it('starts with empty text', () => {
      const { result } = renderHook(() => useSSEStream());

      expect(result.current.text).toBe('');
    });

    it('starts not streaming', () => {
      const { result } = renderHook(() => useSSEStream());

      expect(result.current.isStreaming).toBe(false);
    });

    it('starts with no error', () => {
      const { result } = renderHook(() => useSSEStream());

      expect(result.current.error).toBeNull();
    });
  });

  describe('processStream', () => {
    it('sets isStreaming to true when starting', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([{ type: 'text-delta', textDelta: 'Hi' }]);

      act(() => {
        result.current.processStream(stream);
      });

      expect(result.current.isStreaming).toBe(true);
    });

    it('accumulates text from text-delta events', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([
        { type: 'text-delta', textDelta: 'Hello' },
        { type: 'text-delta', textDelta: ' world' },
        { type: 'text-delta', textDelta: '!' },
        { type: 'finish', finishReason: 'stop' },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.text).toBe('Hello world!');
    });

    it('calls onToolCall when tool-call event received', async () => {
      const onToolCall = vi.fn();
      const { result } = renderHook(() => useSSEStream({ onToolCall }));

      const toolCallEvent = {
        type: 'tool-call' as const,
        toolCallId: 'call-123',
        toolName: 'highlightElement',
        args: { selector: '#btn1' },
      };

      const stream = createMockStream([toolCallEvent, { type: 'finish', finishReason: 'tool-calls' }]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(onToolCall).toHaveBeenCalledWith(toolCallEvent);
    });

    it('calls onFinish when finish event received', async () => {
      const onFinish = vi.fn();
      const { result } = renderHook(() => useSSEStream({ onFinish }));

      const stream = createMockStream([
        { type: 'text-delta', textDelta: 'Done' },
        { type: 'finish', finishReason: 'stop' },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(onFinish).toHaveBeenCalledWith({ type: 'finish', finishReason: 'stop' });
    });

    it('sets error on error event', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([
        { type: 'error', error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.error).toBe('Something went wrong');
    });

    it('sets isStreaming to false when stream ends', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([
        { type: 'text-delta', textDelta: 'Hi' },
        { type: 'finish', finishReason: 'stop' },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.isStreaming).toBe(false);
    });

    it('handles stream read errors', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = new ReadableStream({
        pull(controller) {
          controller.error(new Error('Stream error'));
        },
      });

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.error).toBe('Stream error');
      expect(result.current.isStreaming).toBe(false);
    });
  });

  describe('reset', () => {
    it('clears accumulated text', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([
        { type: 'text-delta', textDelta: 'Hello' },
        { type: 'finish', finishReason: 'stop' },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.text).toBe('Hello');

      act(() => {
        result.current.reset();
      });

      expect(result.current.text).toBe('');
    });

    it('clears error', async () => {
      const { result } = renderHook(() => useSSEStream());

      const stream = createMockStream([
        { type: 'error', error: { code: 'TEST_ERROR', message: 'Error' } },
      ]);

      await act(async () => {
        await result.current.processStream(stream);
      });

      expect(result.current.error).toBe('Error');

      act(() => {
        result.current.reset();
      });

      expect(result.current.error).toBeNull();
    });
  });
});
