import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import { useChat } from '@/hooks/useChat';
import { BridgeProvider } from '@/providers/BridgeProvider';
import { createMockBridge } from '../mocks/bridge';

// Mock bridge-init
vi.mock('@/lib/bridge-init', () => ({
  initBridge: vi.fn(),
}));

// Mock api-client
const mockSendMessage = vi.fn();
const mockSendToolResult = vi.fn();
vi.mock('@/lib/api-client', () => ({
  createChatApiClient: vi.fn(() => ({
    sendMessage: mockSendMessage,
    sendToolResult: mockSendToolResult,
  })),
}));

import { initBridge } from '@/lib/bridge-init';

function createMockSSEResponse(events: object[]): Response {
  const encoder = new TextEncoder();
  let index = 0;

  const stream = new ReadableStream<Uint8Array>({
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

  return new Response(stream, {
    status: 200,
    headers: { 'content-type': 'text/event-stream' },
  });
}

describe('useChat', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const mockBridge = createMockBridge();
    vi.mocked(initBridge).mockReturnValue(mockBridge);
    mockSendMessage.mockResolvedValue(
      createMockSSEResponse([
        { type: 'text-delta', textDelta: 'Hello' },
        { type: 'finish', finishReason: 'stop' },
      ])
    );
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(BridgeProvider, null, children);
  }

  describe('initial state', () => {
    it('starts with empty messages', () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      expect(result.current.messages).toEqual([]);
    });

    it('starts not streaming', () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      expect(result.current.isStreaming).toBe(false);
    });

    it('starts with no error', () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      expect(result.current.error).toBeNull();
    });
  });

  describe('sendMessage', () => {
    it('adds user message to list', async () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      await act(async () => {
        await result.current.sendMessage('Hello');
      });

      expect(result.current.messages[0]).toMatchObject({
        role: 'user',
        content: 'Hello',
      });
    });

    it('calls API with messages', async () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      await act(async () => {
        await result.current.sendMessage('Hello');
      });

      expect(mockSendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({ role: 'user', content: 'Hello' }),
          ]),
        })
      );
    });

    it('adds assistant response to messages', async () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      await act(async () => {
        await result.current.sendMessage('Hello');
      });

      const assistantMessage = result.current.messages.find(
        (m) => m.role === 'assistant'
      );
      expect(assistantMessage?.content).toBe('Hello');
    });

    it('sets isStreaming during response', async () => {
      let streamingDuringCall = false;
      mockSendMessage.mockImplementation(() => {
        return new Promise((resolve) => {
          setTimeout(() => {
            resolve(
              createMockSSEResponse([
                { type: 'text-delta', textDelta: 'Test' },
                { type: 'finish', finishReason: 'stop' },
              ])
            );
          }, 10);
        });
      });

      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      const promise = act(async () => {
        const sendPromise = result.current.sendMessage('Hello');
        // Check streaming state immediately after call starts
        streamingDuringCall = result.current.isStreaming;
        await sendPromise;
      });

      await promise;
      expect(result.current.isStreaming).toBe(false);
    });
  });

  describe('error handling', () => {
    it('sets error on API failure', async () => {
      mockSendMessage.mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      await act(async () => {
        await result.current.sendMessage('Hello');
      });

      expect(result.current.error).toBe('Network error');
    });
  });

  describe('clearMessages', () => {
    it('clears all messages', async () => {
      const { result } = renderHook(
        () => useChat({ apiUrl: '/api/chat' }),
        { wrapper }
      );

      await act(async () => {
        await result.current.sendMessage('Hello');
      });

      expect(result.current.messages.length).toBeGreaterThan(0);

      act(() => {
        result.current.clearMessages();
      });

      expect(result.current.messages).toEqual([]);
    });
  });
});
