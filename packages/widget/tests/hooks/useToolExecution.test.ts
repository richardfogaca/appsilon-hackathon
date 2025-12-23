import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import React from 'react';
import { useToolExecution } from '@/hooks/useToolExecution';
import { BridgeProvider } from '@/providers/BridgeProvider';
import { createMockBridge } from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';

// Mock bridge-init
vi.mock('@/lib/bridge-init', () => ({
  initBridge: vi.fn(),
}));

// Mock api-client
const mockSendToolResult = vi.fn();
vi.mock('@/lib/api-client', () => ({
  createChatApiClient: vi.fn(() => ({
    sendToolResult: mockSendToolResult,
  })),
}));

import { initBridge } from '@/lib/bridge-init';
import { createChatApiClient } from '@/lib/api-client';

describe('useToolExecution', () => {
  let mockBridge: DashboardBridge;

  beforeEach(() => {
    vi.clearAllMocks();
    mockBridge = createMockBridge();
    vi.mocked(initBridge).mockReturnValue(mockBridge);
    mockSendToolResult.mockResolvedValue(new Response(new ReadableStream()));
  });

  function wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(BridgeProvider, null, children);
  }

  it('executes tool and returns result', async () => {
    vi.mocked(mockBridge.navigateTo).mockResolvedValue({ success: true, path: '/home' });

    const { result } = renderHook(
      () => useToolExecution({ apiUrl: '/api/chat', sessionId: 'test-session' }),
      { wrapper }
    );

    let toolResult: unknown;
    await act(async () => {
      toolResult = await result.current.executeTool({
        toolCallId: 'call-123',
        toolName: 'navigateTo',
        args: { path: '/home' },
      });
    });

    expect(toolResult).toEqual({ success: true, path: '/home' });
    expect(mockBridge.navigateTo).toHaveBeenCalledWith('/home');
  });

  it('sends tool result to API', async () => {
    vi.mocked(mockBridge.getCurrentPath).mockReturnValue('/current');

    const { result } = renderHook(
      () => useToolExecution({ apiUrl: '/api/chat', sessionId: 'test-session' }),
      { wrapper }
    );

    await act(async () => {
      await result.current.executeTool({
        toolCallId: 'call-456',
        toolName: 'getCurrentPath',
        args: {},
      });
    });

    expect(mockSendToolResult).toHaveBeenCalledWith({
      sessionId: 'test-session',
      toolCallId: 'call-456',
      result: '/current',
    });
  });

  it('tracks pending tool calls', async () => {
    vi.mocked(mockBridge.navigateTo).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ success: true, path: '/' }), 50))
    );

    const { result } = renderHook(
      () => useToolExecution({ apiUrl: '/api/chat', sessionId: 'test-session' }),
      { wrapper }
    );

    expect(result.current.pendingTools).toHaveLength(0);

    let promise: Promise<unknown>;
    act(() => {
      promise = result.current.executeTool({
        toolCallId: 'call-789',
        toolName: 'navigateTo',
        args: { path: '/' },
      });
    });

    expect(result.current.pendingTools).toContain('call-789');

    await act(async () => {
      await promise;
    });

    expect(result.current.pendingTools).not.toContain('call-789');
  });

  it('returns response stream for continuation', async () => {
    vi.mocked(mockBridge.getCurrentPath).mockReturnValue('/test');
    const responseStream = new ReadableStream();
    mockSendToolResult.mockResolvedValue(new Response(responseStream));

    const { result } = renderHook(
      () => useToolExecution({ apiUrl: '/api/chat', sessionId: 'test-session' }),
      { wrapper }
    );

    let response: Response | undefined;
    await act(async () => {
      const { response: res } = await result.current.executeToolWithResponse({
        toolCallId: 'call-abc',
        toolName: 'getCurrentPath',
        args: {},
      });
      response = res;
    });

    expect(response?.body).toBe(responseStream);
  });

  it('returns error when bridge not available', async () => {
    vi.mocked(initBridge).mockReturnValue(null);

    const { result } = renderHook(
      () => useToolExecution({ apiUrl: '/api/chat', sessionId: 'test-session' }),
      { wrapper }
    );

    let toolResult: unknown;
    await act(async () => {
      toolResult = await result.current.executeTool({
        toolCallId: 'call-xyz',
        toolName: 'navigateTo',
        args: { path: '/' },
      });
    });

    expect(toolResult).toEqual({ success: false, error: 'Bridge not available' });
  });
});
