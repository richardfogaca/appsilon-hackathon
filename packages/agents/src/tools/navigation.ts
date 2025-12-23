/**
 * Navigation Tools
 *
 * Tools for navigating between pages and tabs in the dashboard.
 * - getNavigationTreeTool: Get full navigation structure
 * - navigateToTool: Switch to a page/tab
 * - getCurrentPathTool: Get current location
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type {
  GetNavigationTreeResult,
  NavigateToResult,
  GetCurrentPathResult,
} from '../types/tool-results';
import { getBridge } from './bridge-context';

// =============================================================================
// Navigation Node Schema (for reuse)
// =============================================================================

const navigationNodeSchema: z.ZodType<unknown> = z.lazy(() =>
  z.object({
    id: z.string(),
    label: z.string(),
    path: z.string(),
    type: z.string(),
    description: z.string().optional(),
    children: z.array(navigationNodeSchema).optional(),
  })
);

// =============================================================================
// getNavigationTreeTool
// =============================================================================

/**
 * Get the full navigation structure of the dashboard.
 */
export const getNavigationTreeTool = createTool({
  id: 'getNavigationTree',
  description:
    'Get the full navigation structure of the dashboard including all pages and tabs. Use this to understand what pages are available and how they are organized.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    count: z.number().describe('Total number of top-level navigation nodes'),
    tree: z.array(navigationNodeSchema).describe('Navigation tree structure'),
  }),
  execute: async ({ runtimeContext }) => {
    const bridge = getBridge(runtimeContext);

    const tree = await bridge.getNavigationStructure();

    return {
      count: tree.length,
      tree,
    } satisfies GetNavigationTreeResult;
  },
});

// =============================================================================
// navigateToTool
// =============================================================================

/**
 * Navigate to a specific page or tab in the dashboard.
 * Supports direct path navigation or fuzzy search.
 */
export const navigateToTool = createTool({
  id: 'navigateTo',
  description:
    'Navigate to a specific page or tab in the dashboard. You can provide an exact path or use fuzzy matching to find the destination.',
  inputSchema: z.object({
    path: z.string().describe('The path or search term to navigate to'),
    fuzzy: z
      .boolean()
      .optional()
      .describe('If true, use fuzzy matching to find the page'),
  }),
  outputSchema: z.object({
    success: z.boolean().describe('Whether navigation was successful'),
    newPath: z
      .string()
      .nullable()
      .describe('New path after navigation, or null if failed'),
    error: z
      .string()
      .nullable()
      .describe('Error message if navigation failed'),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { path, fuzzy } = context;

    let targetPath = path;

    // If fuzzy matching is enabled, search for the best match
    if (fuzzy) {
      const matches = await bridge.searchNavigation(path);
      const firstMatch = matches[0];
      if (firstMatch) {
        targetPath = firstMatch.node.path;
      }
    }

    const result = await bridge.navigateTo(targetPath);

    if (result.success) {
      return {
        success: true,
        newPath: result.newPath ?? targetPath,
        error: null,
      } satisfies NavigateToResult;
    }

    return {
      success: false,
      newPath: null,
      error: result.error ?? 'Navigation failed',
    } satisfies NavigateToResult;
  },
});

// =============================================================================
// getCurrentPathTool
// =============================================================================

/**
 * Get the current navigation path.
 */
export const getCurrentPathTool = createTool({
  id: 'getCurrentPath',
  description:
    'Get the current navigation path. Use this to understand where the user is in the dashboard.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    path: z.string().describe('Current navigation path'),
  }),
  execute: async ({ runtimeContext }) => {
    const bridge = getBridge(runtimeContext);

    const path = bridge.getCurrentPath();

    return {
      path,
    } satisfies GetCurrentPathResult;
  },
});
