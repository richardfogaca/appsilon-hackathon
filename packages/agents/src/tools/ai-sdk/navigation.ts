/**
 * Navigation tools for AI SDK.
 * Handle page/tab navigation within the dashboard.
 */

import { tool } from 'ai';
import { z } from 'zod';
import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Creates navigation-related tools.
 */
export function createNavigationTools(bridge: DashboardBridge) {
  return {
    /**
     * Navigate to a specific page, tab, or section.
     */
    navigateTo: tool({
      description:
        'Navigate to a specific page, tab, or section in the dashboard. Use this when the user wants to go to a different view.',
      parameters: z.object({
        path: z.string().describe('The path or identifier to navigate to (e.g., "overview", "regional", "settings")'),
      }),
      execute: async ({ path }) => {
        const result = await bridge.navigateTo(path);
        if (result.success) {
          return {
            success: true,
            message: `Navigated to ${result.newPath}`,
            newPath: result.newPath,
          };
        }
        return {
          success: false,
          error: result.error || 'Navigation failed',
        };
      },
    }),

    /**
     * Get the current navigation path.
     */
    getCurrentPath: tool({
      description: 'Get the current page or tab that the user is viewing.',
      parameters: z.object({}),
      execute: async () => {
        const path = bridge.getCurrentPath();
        return {
          currentPath: path,
        };
      },
    }),

    /**
     * Get the full navigation tree structure.
     */
    getNavigationTree: tool({
      description: 'Get the complete navigation structure of the dashboard including all pages, tabs, and sections.',
      parameters: z.object({}),
      execute: async () => {
        const nodes = await bridge.getNavigationStructure();
        return {
          navigation: nodes.map((node) => ({
            id: node.id,
            label: node.label,
            path: node.path,
            type: node.type,
            children: node.children?.map((child) => ({
              id: child.id,
              label: child.label,
              path: child.path,
              type: child.type,
            })),
          })),
        };
      },
    }),

    /**
     * Search for navigation destinations.
     */
    searchNavigation: tool({
      description: 'Search for pages or tabs matching a query. Use this to find the right destination when the user describes what they want to see.',
      parameters: z.object({
        query: z.string().describe('Search query (e.g., "sales report", "settings", "regional data")'),
      }),
      execute: async ({ query }) => {
        const matches = await bridge.searchNavigation(query);
        return {
          matches: matches.slice(0, 5).map((match) => ({
            path: match.node.path,
            label: match.node.label,
            type: match.node.type,
            score: match.score,
            matchType: match.matchType,
          })),
        };
      },
    }),
  };
}

export type NavigationTools = ReturnType<typeof createNavigationTools>;
