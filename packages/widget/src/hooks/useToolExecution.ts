/**
 * useToolExecution Hook
 *
 * Executes tool calls from the AI assistant and sends results back to the API.
 */

import { useState, useCallback, useMemo } from 'react';
import { useBridge } from '../providers/BridgeProvider';
import { executeToolCall } from '../lib/tool-executor';
import { createChatApiClient, type ChatApiClient } from '../lib/api-client';

export interface UseToolExecutionOptions {
  apiUrl: string;
  sessionId: string;
}

export interface ToolCallParams {
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

export interface ToolExecutionResult {
  result: unknown;
  response?: Response;
}

export interface UseToolExecutionReturn {
  executeTool: (params: ToolCallParams) => Promise<unknown>;
  executeToolWithResponse: (params: ToolCallParams) => Promise<ToolExecutionResult>;
  pendingTools: string[];
}

/**
 * Hook for executing tool calls from the AI and sending results to the API.
 *
 * @param options - API URL and session ID
 * @returns Tool execution functions and state
 */
export function useToolExecution(options: UseToolExecutionOptions): UseToolExecutionReturn {
  const { apiUrl, sessionId } = options;
  const { bridge } = useBridge();

  const [pendingTools, setPendingTools] = useState<string[]>([]);

  const apiClient = useMemo<ChatApiClient>(() => createChatApiClient({ apiUrl }), [apiUrl]);

  const executeToolWithResponse = useCallback(
    async (params: ToolCallParams): Promise<ToolExecutionResult> => {
      const { toolCallId, toolName, args } = params;

      // Track pending
      setPendingTools((prev) => [...prev, toolCallId]);

      try {
        // Check if bridge is available
        if (!bridge) {
          return { result: { success: false, error: 'Bridge not available' } };
        }

        // Execute the tool
        const result = await executeToolCall(bridge, { toolName, args });

        // Send result to API for continuation
        const response = await apiClient.sendToolResult({
          sessionId,
          toolCallId,
          result,
        });

        return { result, response };
      } finally {
        // Remove from pending
        setPendingTools((prev) => prev.filter((id) => id !== toolCallId));
      }
    },
    [bridge, apiClient, sessionId]
  );

  const executeTool = useCallback(
    async (params: ToolCallParams): Promise<unknown> => {
      const { result } = await executeToolWithResponse(params);
      return result;
    },
    [executeToolWithResponse]
  );

  return {
    executeTool,
    executeToolWithResponse,
    pendingTools,
  };
}
