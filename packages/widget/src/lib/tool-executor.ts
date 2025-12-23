/**
 * Tool Executor
 *
 * Maps tool names from the AI to bridge methods and executes them.
 */

import type { DashboardBridge, HighlightOptions } from '@shiny-ai/bridge';

interface ToolCallParams {
  toolName: string;
  args: Record<string, unknown>;
}

type ToolResult = unknown;

/**
 * Execute a tool call against the dashboard bridge.
 *
 * @param bridge - The dashboard bridge instance
 * @param params - Tool name and arguments
 * @returns The result of the tool execution
 */
export async function executeToolCall(
  bridge: DashboardBridge,
  params: ToolCallParams
): Promise<ToolResult> {
  const { toolName, args } = params;

  try {
    switch (toolName) {
      // Navigation
      case 'navigateTo':
        return await bridge.navigateTo(args.path as string);

      case 'getCurrentPath':
        return bridge.getCurrentPath();

      case 'searchNavigation':
        return await bridge.searchNavigation(args.query as string);

      // UI Manipulation
      case 'highlightElement':
        await bridge.highlightElement(
          args.selector as string,
          args.options as HighlightOptions | undefined
        );
        return { success: true };

      case 'clearHighlights':
        await bridge.clearHighlights();
        return { success: true };

      case 'scrollToElement':
        await bridge.scrollToElement(args.selector as string);
        return { success: true };

      // Introspection
      case 'getComponents':
        return await bridge.getComponents();

      case 'getCurrentContext':
        return await bridge.getCurrentContext();

      case 'searchComponents':
        return await bridge.searchComponents(args.query as string);

      case 'getNavigationStructure':
        return await bridge.getNavigationStructure();

      case 'introspect':
        return await bridge.introspect();

      // Actions (Level 2)
      case 'executeAction':
        if (!bridge.supportsActions()) {
          return { success: false, error: 'Actions not supported' };
        }
        return await bridge.executeAction({
          type: args.type as string,
          params: (args.params as Record<string, unknown>) ?? {},
          targetComponent: args.targetComponent as string | undefined,
        });

      case 'getAvailableActions':
        return await bridge.getAvailableActions();

      // Data (Level 3)
      case 'queryData':
        if (!bridge.supportsDataQueries()) {
          return { success: false, error: 'Data queries not supported' };
        }
        // Args contains query fields directly: source, filters, orderBy, limit, etc.
        return await bridge.queryData(args as Parameters<typeof bridge.queryData>[0]);

      case 'getDataSchema':
        return await bridge.getDataSchema();

      default:
        return { success: false, error: `Unknown tool: ${toolName}` };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Tool execution failed';
    return { success: false, error: message };
  }
}

/**
 * Tool executor class for convenient usage with a bridge instance.
 */
export class ToolExecutor {
  constructor(private bridge: DashboardBridge) {}

  /**
   * Execute a tool by name with arguments.
   */
  async execute(toolName: string, args: Record<string, unknown>): Promise<ToolResult> {
    return executeToolCall(this.bridge, { toolName, args });
  }
}
