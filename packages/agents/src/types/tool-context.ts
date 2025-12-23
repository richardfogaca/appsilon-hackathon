/**
 * Tool Context Types
 *
 * Defines the context provided to all agent tools during execution.
 * The bridge is injected by the workflow/agent runtime.
 */

import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Context provided to all agent tools during execution.
 * The bridge is injected by the workflow/agent runtime.
 */
export interface ToolContext {
  /** Dashboard bridge instance for interacting with the UI */
  bridge: DashboardBridge;
}
