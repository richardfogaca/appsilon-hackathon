/**
 * Context Builder
 *
 * Creates server-side bridge and runtime context for agent tool execution.
 */

import type {
  CapabilityLevel,
  DataQuery,
  DashboardAction,
  HighlightOptions,
  DataResult,
  ComponentMatch,
  NavigationMatch,
} from '@shiny-ai/bridge';
import type { DashboardContext } from '@/types';
import { ToolCallQueue } from '../streaming/tool-queue';
import type { StreamHandler } from '../streaming/stream-handler';

/**
 * Runtime context interface for Mastra tools
 */
export interface RuntimeContext {
  get(key: string): unknown;
}

/**
 * Validation result for action validation
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Server-side bridge interface
 * Subset of DashboardBridge that the server implements
 */
export interface ServerBridge {
  getCapabilityLevel: () => CapabilityLevel;
  supportsActions: () => boolean;
  supportsDataQueries: () => boolean;
  getComponents: () => Promise<DashboardContext['visibleComponents']>;
  getCurrentContext: () => Promise<{
    currentPage: string;
    visibleComponents: DashboardContext['visibleComponents'];
    activeFilters: { id: string; value?: unknown; label?: string }[];
  }>;
  getCurrentPath: () => string;
  getDataSchema: () => Promise<DashboardContext['dataSchema']>;
  getAvailableActions: () => Promise<DashboardContext['availableActions']>;
  getNavigationStructure: () => Promise<unknown[]>;
  highlightElement: (selector: string, options?: HighlightOptions) => Promise<void>;
  scrollToElement: (selector: string) => Promise<void>;
  clearHighlights: () => Promise<void>;
  navigateTo: (path: string) => Promise<{ success: boolean; previousPath: string; newPath: string }>;
  validateAction: (action: DashboardAction) => Promise<ValidationResult>;
  executeAction: (action: DashboardAction) => Promise<{ success: boolean }>;
  queryData: (query: DataQuery) => Promise<DataResult>;
  searchComponents: (query: string) => Promise<ComponentMatch[]>;
  searchNavigation: (query: string) => Promise<NavigationMatch[]>;
  onEvent: () => () => void;
  introspect: () => Promise<{
    currentPage: string;
    inputs: Record<string, unknown>;
    outputs: { id: string; type: string; visible: boolean }[];
    timestamp: number;
  }>;
}

/**
 * Create a server-side bridge that uses request context
 *
 * Server-side tools use the dashboard context from the request directly.
 * Client-side tools queue tool calls to be streamed back.
 * Bidirectional tools (queryData) use streamHandler to wait for client response.
 */
export function createServerBridge(
  dashboardContext: DashboardContext,
  toolCallQueue: ToolCallQueue,
  streamHandler?: StreamHandler
): ServerBridge {
  const getCapabilityLevel = (): CapabilityLevel => {
    if (dashboardContext.dataSchema?.sources?.length) return 'level-3';
    if (dashboardContext.availableActions?.length) return 'level-2';
    if (dashboardContext.manifestId) return 'level-1';
    return 'level-0';
  };

  return {
    // Capability detection
    getCapabilityLevel,

    supportsActions: () => Boolean(dashboardContext.availableActions?.length),

    supportsDataQueries: () => Boolean(dashboardContext.dataSchema?.sources?.length),

    // Server-side introspection (uses request context)
    async getComponents() {
      return dashboardContext.visibleComponents;
    },

    async getCurrentContext() {
      return {
        currentPage: dashboardContext.currentPage,
        visibleComponents: dashboardContext.visibleComponents,
        activeFilters: dashboardContext.activeFilters.map((f) => ({
          id: f.id,
          value: f.value,
          label: f.label,
        })),
      };
    },

    getCurrentPath() {
      return dashboardContext.currentPage;
    },

    async getDataSchema() {
      return (
        dashboardContext.dataSchema ?? {
          sources: [],
        }
      );
    },

    async getAvailableActions() {
      return dashboardContext.availableActions ?? [];
    },

    async getNavigationStructure() {
      // Navigation structure would come from manifest, not implemented here
      return [];
    },

    // Client-side operations (queue for streaming)
    async highlightElement(selector: string, options?: HighlightOptions) {
      toolCallQueue.add('highlightElement', { selector, ...options });
    },

    async scrollToElement(selector: string) {
      toolCallQueue.add('scrollToElement', { selector });
    },

    async clearHighlights() {
      toolCallQueue.add('clearHighlights', {});
    },

    async navigateTo(path: string) {
      const toolCallId = `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Without streamHandler, fall back to queue-only (backwards compat)
      if (!streamHandler) {
        toolCallQueue.add('navigateTo', { path });
        return { success: true, previousPath: dashboardContext.currentPage, newPath: path };
      }

      // Stream tool call to client and wait for execution result
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId,
        toolName: 'navigateTo',
        args: { path },
      });

      try {
        const result = await streamHandler.waitForToolResult(toolCallId, 10000);
        return result as { success: boolean; previousPath: string; newPath: string };
      } catch (error) {
        console.error('[ServerBridge.navigateTo] Failed:', error);
        return { success: false, previousPath: dashboardContext.currentPage, newPath: path };
      }
    },

    async validateAction(action: DashboardAction): Promise<ValidationResult> {
      // Validate action against available actions
      const availableActions = dashboardContext.availableActions ?? [];
      const actionDef = availableActions.find((a) => a.id === action.type);

      if (!actionDef) {
        return {
          valid: false,
          errors: [`Unknown action type: ${action.type}`],
          warnings: [],
        };
      }

      // Check required parameters
      const errors: string[] = [];
      const params = actionDef.parameters ?? [];
      for (const param of params) {
        const paramDef = param as { name: string; required?: boolean };
        if (paramDef.required && !(paramDef.name in (action.params ?? {}))) {
          errors.push(`Missing required parameter: ${paramDef.name}`);
        }
      }

      return {
        valid: errors.length === 0,
        errors,
        warnings: [],
      };
    },

    async executeAction(action: DashboardAction) {
      const toolCallId = `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Without streamHandler, fall back to queue-only (backwards compat)
      if (!streamHandler) {
        toolCallQueue.add('executeAction', {
          type: action.type,
          params: action.params,
          targetComponent: action.targetComponent,
        });
        return { success: true };
      }

      // Stream tool call to client and wait for execution result
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId,
        toolName: 'executeAction',
        args: {
          type: action.type,
          params: action.params,
          targetComponent: action.targetComponent,
        },
      });

      try {
        const result = await streamHandler.waitForToolResult(toolCallId, 10000);
        return result as { success: boolean; message?: string; error?: string };
      } catch (error) {
        console.error('[ServerBridge.executeAction] Failed:', error);
        return { success: false, error: String(error) };
      }
    },

    async queryData(query: DataQuery): Promise<DataResult> {
      console.log('[ServerBridge.queryData] Starting query:', JSON.stringify(query));

      // Generate unique tool call ID (don't add to queue - this is a bidirectional tool)
      const toolCallId = `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Without streamHandler, fall back to empty (backwards compat)
      if (!streamHandler) {
        console.log('[ServerBridge.queryData] No streamHandler, returning empty');
        return { data: [], totalCount: 0 };
      }

      // Stream tool call to client immediately
      console.log('[ServerBridge.queryData] Streaming tool-call event:', toolCallId);
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId,
        toolName: 'queryData',
        args: {
          source: query.source,
          select: query.select,
          filters: query.filters,
          groupBy: query.groupBy,
          orderBy: query.orderBy,
          limit: query.limit,
          offset: query.offset,
          aggregations: query.aggregations,
        },
      });
      console.log('[ServerBridge.queryData] Tool-call event streamed, waiting for result...');

      // Wait for client to execute and respond (30 second timeout)
      try {
        const result = await streamHandler.waitForToolResult(toolCallId, 30000);
        console.log('[ServerBridge.queryData] Got result:', JSON.stringify(result));
        const dataResult = result as DataResult;
        return {
          data: Array.isArray(dataResult?.data) ? dataResult.data : [],
          totalCount: dataResult?.totalCount ?? 0,
        };
      } catch (error) {
        console.error(`[ServerBridge.queryData] Failed for ${toolCallId}:`, error);
        return { data: [], totalCount: 0 };
      }
    },

    async searchComponents(query: string): Promise<ComponentMatch[]> {
      // Generate unique tool call ID
      const toolCallId = `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Without streamHandler, fall back to empty (backwards compat)
      if (!streamHandler) {
        return [];
      }

      // Stream tool call to client immediately
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId,
        toolName: 'searchComponents',
        args: { query },
      });

      // Wait for client to execute and respond (30 second timeout)
      try {
        const result = await streamHandler.waitForToolResult(toolCallId, 30000);
        const matches = result as ComponentMatch[];
        return Array.isArray(matches) ? matches : [];
      } catch (error) {
        console.error(`[ServerBridge.searchComponents] Failed for ${toolCallId}:`, error);
        return [];
      }
    },

    async searchNavigation(query: string): Promise<NavigationMatch[]> {
      // Generate unique tool call ID
      const toolCallId = `tc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Without streamHandler, fall back to empty (backwards compat)
      if (!streamHandler) {
        return [];
      }

      // Stream tool call to client immediately
      await streamHandler.writeEvent({
        type: 'tool-call',
        toolCallId,
        toolName: 'searchNavigation',
        args: { query },
      });

      // Wait for client to execute and respond (30 second timeout)
      try {
        const result = await streamHandler.waitForToolResult(toolCallId, 30000);
        const matches = result as NavigationMatch[];
        return Array.isArray(matches) ? matches : [];
      } catch (error) {
        console.error(`[ServerBridge.searchNavigation] Failed for ${toolCallId}:`, error);
        return [];
      }
    },

    // Event handling (not supported server-side)
    onEvent() {
      return () => {};
    },

    // Full introspection
    async introspect() {
      return {
        currentPage: dashboardContext.currentPage,
        inputs: {},
        outputs: dashboardContext.visibleComponents.map((c) => ({
          id: c.id,
          type: c.type as 'plot' | 'table' | 'text' | 'html' | 'image' | 'custom',
          visible: true,
        })),
        timestamp: Date.now(),
      };
    },
  };
}

/**
 * Create a runtime context that wraps the bridge
 */
export function createRuntimeContext(bridge: ServerBridge): RuntimeContext {
  return {
    get(key: string): unknown {
      if (key === 'bridge') return bridge;
      return undefined;
    },
  };
}
