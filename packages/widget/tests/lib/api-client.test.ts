import { describe, it, expect, beforeEach, vi, type MockedFunction } from 'vitest';
import { ChatApiClient, createChatApiClient } from '@/lib/api-client';
import type { Message, DashboardContext } from '@/lib/types';

describe('ChatApiClient', () => {
  let client: ChatApiClient;
  let mockFetch: MockedFunction<typeof fetch>;

  beforeEach(() => {
    mockFetch = vi.fn();
    global.fetch = mockFetch;
    client = createChatApiClient({ apiUrl: 'http://localhost:3000/api/chat' });
  });

  describe('sendMessage', () => {
    it('sends POST request to the API URL', async () => {
      const mockResponse = new Response(new ReadableStream(), {
        status: 200,
        headers: { 'content-type': 'text/event-stream' },
      });
      mockFetch.mockResolvedValue(mockResponse);

      const messages: Message[] = [{ role: 'user', content: 'Hello' }];
      await client.sendMessage({ sessionId: 'test-session', messages });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/chat',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-Session-Id': 'test-session',
          }),
        })
      );
    });

    it('includes messages in request body', async () => {
      const mockResponse = new Response(new ReadableStream(), { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      const messages: Message[] = [
        { role: 'user', content: 'Hello' },
        { role: 'assistant', content: 'Hi there!' },
      ];
      await client.sendMessage({ sessionId: 'test-session', messages });

      const body = JSON.parse(mockFetch.mock.calls[0][1]?.body as string);
      expect(body.messages).toEqual(messages);
    });

    it('includes dashboard context when provided', async () => {
      const mockResponse = new Response(new ReadableStream(), { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      const context: DashboardContext = {
        currentPath: '/dashboard',
        availableComponents: [{ id: 'chart1', type: 'plot' }],
        activeFilters: { region: 'US' },
      };

      await client.sendMessage({
        sessionId: 'test-session',
        messages: [{ role: 'user', content: 'Hello' }],
        dashboardContext: context,
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1]?.body as string);
      expect(body.dashboardContext).toEqual(context);
    });

    it('returns the response stream', async () => {
      const stream = new ReadableStream();
      const mockResponse = new Response(stream, { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      const result = await client.sendMessage({
        sessionId: 'test-session',
        messages: [{ role: 'user', content: 'Hello' }],
      });

      expect(result.body).toBe(stream);
    });

    it('throws on non-ok response', async () => {
      const mockResponse = new Response('Internal Server Error', { status: 500 });
      mockFetch.mockResolvedValue(mockResponse);

      await expect(
        client.sendMessage({
          sessionId: 'test-session',
          messages: [{ role: 'user', content: 'Hello' }],
        })
      ).rejects.toThrow('Chat API request failed: 500');
    });

    it('throws on network error', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(
        client.sendMessage({
          sessionId: 'test-session',
          messages: [{ role: 'user', content: 'Hello' }],
        })
      ).rejects.toThrow('Network error');
    });
  });

  describe('sendToolResult', () => {
    it('sends POST request to tool-result endpoint', async () => {
      const mockResponse = new Response(new ReadableStream(), { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      await client.sendToolResult({
        sessionId: 'test-session',
        toolCallId: 'call-123',
        result: { success: true, data: 'result' },
      });

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3000/api/chat/tool-result',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'X-Session-Id': 'test-session',
          }),
        })
      );
    });

    it('includes tool result in request body', async () => {
      const mockResponse = new Response(new ReadableStream(), { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      const result = { success: true, elements: ['#btn1', '#btn2'] };

      await client.sendToolResult({
        sessionId: 'test-session',
        toolCallId: 'call-456',
        result,
      });

      const body = JSON.parse(mockFetch.mock.calls[0][1]?.body as string);
      expect(body.toolCallId).toBe('call-456');
      expect(body.result).toEqual(result);
    });

    it('returns the response stream for continuation', async () => {
      const stream = new ReadableStream();
      const mockResponse = new Response(stream, { status: 200 });
      mockFetch.mockResolvedValue(mockResponse);

      const result = await client.sendToolResult({
        sessionId: 'test-session',
        toolCallId: 'call-123',
        result: { success: true },
      });

      expect(result.body).toBe(stream);
    });

    it('throws on non-ok response', async () => {
      const mockResponse = new Response('Bad Request', { status: 400 });
      mockFetch.mockResolvedValue(mockResponse);

      await expect(
        client.sendToolResult({
          sessionId: 'test-session',
          toolCallId: 'call-123',
          result: { success: true },
        })
      ).rejects.toThrow('Tool result request failed: 400');
    });
  });

  describe('factory function', () => {
    it('creates client with custom API URL', () => {
      const customClient = createChatApiClient({
        apiUrl: 'https://custom.api/chat',
      });

      expect(customClient).toBeDefined();
    });
  });
});
