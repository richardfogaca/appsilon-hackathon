/**
 * Bridge Context Utilities
 *
 * Shared utilities for extracting the DashboardBridge from Mastra RuntimeContext.
 */

import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Interface for RuntimeContext that provides bridge access.
 */
export interface BridgeRuntimeContext {
  get: (key: string) => unknown;
}

/**
 * Gets the DashboardBridge from runtime context with proper typing.
 * @throws Error if bridge is not found in runtime context
 */
export function getBridge(runtimeContext: BridgeRuntimeContext): DashboardBridge {
  const bridge = runtimeContext.get('bridge');
  if (!bridge) {
    throw new Error('DashboardBridge not found in runtime context. Ensure bridge is set before tool execution.');
  }
  return bridge as DashboardBridge;
}
