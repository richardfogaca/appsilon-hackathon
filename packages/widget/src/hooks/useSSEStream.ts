/**
 * useSSEStream Hook
 *
 * Consumes a ReadableStream of SSE events and provides
 * accumulated text content and streaming state.
 */

import { useState, useCallback, useRef } from 'react';
import { parseSSEEvent } from '../lib/sse-parser';
import type { ToolCallEvent, FinishEvent } from '../lib/types';

export interface UseSSEStreamOptions {
  onToolCall?: (event: ToolCallEvent) => void;
  onFinish?: (event: FinishEvent) => void;
}

export interface UseSSEStreamReturn {
  text: string;
  isStreaming: boolean;
  error: string | null;
  processStream: (stream: ReadableStream<Uint8Array>) => Promise<void>;
  reset: () => void;
}

/**
 * Hook for processing SSE streams
 *
 * @param options - Event callbacks
 * @returns Stream state and control functions
 */
export function useSSEStream(options: UseSSEStreamOptions = {}): UseSSEStreamReturn {
  const { onToolCall, onFinish } = options;

  const [text, setText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textRef = useRef('');

  const processStream = useCallback(
    async (stream: ReadableStream<Uint8Array>): Promise<void> => {
      setIsStreaming(true);
      setError(null);
      textRef.current = '';
      setText('');

      const decoder = new TextDecoder();
      const reader = stream.getReader();
      let buffer = '';

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          buffer += decoder.decode(value, { stream: true });

          // Split by double newlines (SSE event separator)
          const eventBlocks = buffer.split('\n\n');
          // Keep the last incomplete block in the buffer
          buffer = eventBlocks.pop() || '';

          for (const block of eventBlocks) {
            const event = parseSSEEvent(block);

            if (!event) {
              continue;
            }

            switch (event.type) {
              case 'text-delta':
                textRef.current += event.textDelta;
                setText(textRef.current);
                break;

              case 'tool-call':
                onToolCall?.(event);
                break;

              case 'finish':
                onFinish?.(event);
                break;

              case 'error':
                setError(event.error.message);
                break;
            }
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Stream processing failed';
        setError(message);
      } finally {
        setIsStreaming(false);
      }
    },
    [onToolCall, onFinish]
  );

  const reset = useCallback(() => {
    setText('');
    setError(null);
    textRef.current = '';
  }, []);

  return {
    text,
    isStreaming,
    error,
    processStream,
    reset,
  };
}
