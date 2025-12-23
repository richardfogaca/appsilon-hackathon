/**
 * Location Tools
 *
 * Tools for finding and highlighting elements in the dashboard.
 * - searchComponentsTool: Fuzzy search for components
 * - highlightElementTool: Highlight and scroll to element
 * - clearHighlightsTool: Remove all highlights
 * - scrollToElementTool: Scroll element into view
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type { HighlightType } from '@shiny-ai/bridge';
import type {
  SearchComponentsResult,
  HighlightElementResult,
  ClearHighlightsResult,
  ScrollToElementResult,
} from '../types/tool-results';
import { getBridge } from './bridge-context';

// =============================================================================
// searchComponentsTool
// =============================================================================

/**
 * Search for UI components by name, type, or description.
 */
export const searchComponentsTool = createTool({
  id: 'searchComponents',
  description:
    'Search for UI components by name, type, or description. Use this to find specific charts, filters, or tables when you know partial information about them.',
  inputSchema: z.object({
    query: z
      .string()
      .describe('Search query (e.g., "date filter", "revenue chart")'),
    type: z
      .enum(['chart', 'filter', 'table', 'input', 'any'])
      .optional()
      .describe('Filter results by component type'),
    limit: z
      .number()
      .default(5)
      .describe('Maximum number of results to return'),
  }),
  outputSchema: z.object({
    found: z.number().describe('Number of matches found'),
    matches: z.array(
      z.object({
        component: z.object({
          id: z.string(),
          type: z.string(),
          subtype: z.string().optional(),
          label: z.string().optional(),
          selector: z.string().optional(),
        }),
        score: z.number(),
        matchReason: z.string(),
      })
    ),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { query, type, limit } = context;

    let matches = await bridge.searchComponents(query);

    // Filter by type if specified (and not 'any')
    if (type && type !== 'any') {
      matches = matches.filter((m) => m.component.type === type);
    }

    // Apply limit
    matches = matches.slice(0, limit);

    return {
      found: matches.length,
      matches,
    } satisfies SearchComponentsResult;
  },
});

// =============================================================================
// highlightElementTool
// =============================================================================

/**
 * Highlight an element in the dashboard.
 */
export const highlightElementTool = createTool({
  id: 'highlightElement',
  description:
    'Highlight an element in the dashboard to draw attention to it. Optionally scroll the element into view.',
  inputSchema: z.object({
    selector: z.string().describe('CSS selector or component ID to highlight'),
    color: z
      .string()
      .optional()
      .describe('Highlight color (e.g., "yellow", "#ff0")'),
    highlightType: z
      .enum(['pulse', 'outline', 'spotlight', 'arrow', 'tooltip'])
      .optional()
      .describe('Highlight visual style'),
    scrollTo: z
      .boolean()
      .optional()
      .describe('Whether to scroll the element into view'),
  }),
  outputSchema: z.object({
    success: z.boolean().describe('Whether the highlight was applied'),
    selector: z.string().describe('Selector that was highlighted'),
    message: z.string().describe('Human-readable message'),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { selector, color, highlightType, scrollTo } = context;

    // Build highlight options - only include defined properties
    const options: { type: HighlightType; color?: string } = {
      type: (highlightType ?? 'pulse') as HighlightType,
    };
    if (color !== undefined) {
      options.color = color;
    }

    await bridge.highlightElement(selector, options);

    // Scroll if requested
    if (scrollTo) {
      await bridge.scrollToElement(selector);
    }

    return {
      success: true,
      selector,
      message: `Highlighted ${selector}`,
    } satisfies HighlightElementResult;
  },
});

// =============================================================================
// clearHighlightsTool
// =============================================================================

/**
 * Clear all highlights from the dashboard.
 */
export const clearHighlightsTool = createTool({
  id: 'clearHighlights',
  description: 'Clear all highlight effects from the dashboard.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    success: z.boolean().describe('Whether highlights were cleared'),
  }),
  execute: async ({ runtimeContext }) => {
    const bridge = getBridge(runtimeContext);

    await bridge.clearHighlights();

    return {
      success: true,
    } satisfies ClearHighlightsResult;
  },
});

// =============================================================================
// scrollToElementTool
// =============================================================================

/**
 * Scroll an element into view.
 */
export const scrollToElementTool = createTool({
  id: 'scrollToElement',
  description:
    'Scroll an element into view. Use this to bring a specific component into the visible area.',
  inputSchema: z.object({
    selector: z.string().describe('CSS selector or component ID to scroll to'),
  }),
  outputSchema: z.object({
    success: z.boolean().describe('Whether scroll was successful'),
    selector: z.string().describe('Selector that was scrolled to'),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { selector } = context;

    await bridge.scrollToElement(selector);

    return {
      success: true,
      selector,
    } satisfies ScrollToElementResult;
  },
});
