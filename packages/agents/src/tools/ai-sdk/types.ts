/**
 * Types for AI SDK tool factories.
 */

import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Factory function signature for creating AI SDK tools.
 * Receives a bridge instance and returns a tools object.
 */
export type ToolFactory<T> = (bridge: DashboardBridge) => T;

/**
 * Context passed to tool execution - can be a full bridge or partial context.
 * Used for server-side tools that only need dashboardContext data.
 */
export interface ToolExecutionContext {
  currentPage?: string;
  visibleComponents?: Array<{
    id: string;
    type: string;
    label?: string;
    selector: string;
  }>;
  activeFilters?: Array<{
    id: string;
    value: unknown;
    label?: string;
  }>;
}

/**
 * Categorizes tools by where they execute.
 */
export type ToolCategory = 'server' | 'client';

/**
 * Tool definition with category metadata.
 */
export interface CategorizedTool {
  name: string;
  category: ToolCategory;
  description: string;
}
