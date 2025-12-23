/**
 * Location tools for AI SDK.
 * Handle finding, highlighting, and scrolling to UI elements.
 */

import { tool } from 'ai';
import { z } from 'zod';
import type { DashboardBridge, HighlightType } from '@shiny-ai/bridge';

/**
 * Creates location-related tools.
 */
export function createLocationTools(bridge: DashboardBridge) {
  return {
    /**
     * Search for UI components matching a description.
     */
    searchComponents: tool({
      description:
        'Search for UI components in the dashboard matching a natural language description. Use this to find charts, tables, filters, or buttons.',
      parameters: z.object({
        query: z.string().describe('Search query describing the component (e.g., "revenue chart", "date filter", "export button")'),
      }),
      execute: async ({ query }) => {
        const matches = await bridge.searchComponents(query);
        return {
          components: matches.slice(0, 5).map((match) => ({
            id: match.component.id,
            type: match.component.type,
            subtype: match.component.subtype,
            label: match.component.label,
            selector: match.component.selector,
            score: match.score,
            matchReason: match.matchReason,
          })),
        };
      },
    }),

    /**
     * Highlight an element to draw user attention.
     */
    highlightElement: tool({
      description:
        'Visually highlight a UI element to show the user where something is. The element will pulse or glow to attract attention.',
      parameters: z.object({
        selector: z.string().describe('CSS selector for the element to highlight (e.g., "#revenue-chart", ".filter-panel")'),
        type: z
          .enum(['pulse', 'outline', 'spotlight', 'arrow', 'tooltip'])
          .optional()
          .describe('Type of highlight effect'),
        label: z.string().optional().describe('Optional text label to display near the highlight'),
        duration: z.number().optional().describe('Duration in milliseconds (0 = persistent until cleared)'),
      }),
      execute: async ({ selector, type, label, duration }) => {
        const options = {
          type: (type || 'pulse') as HighlightType,
          duration: duration ?? 3000,
          ...(label !== undefined && { label }),
        };
        await bridge.highlightElement(selector, options);
        return {
          success: true,
          message: `Highlighted element: ${selector}`,
        };
      },
    }),

    /**
     * Scroll an element into view.
     */
    scrollToElement: tool({
      description: 'Scroll the page to bring a specific element into view.',
      parameters: z.object({
        selector: z.string().describe('CSS selector for the element to scroll to'),
      }),
      execute: async ({ selector }) => {
        await bridge.scrollToElement(selector);
        return {
          success: true,
          message: `Scrolled to element: ${selector}`,
        };
      },
    }),

    /**
     * Clear all active highlights.
     */
    clearHighlights: tool({
      description: 'Remove all active highlights from the dashboard.',
      parameters: z.object({}),
      execute: async () => {
        await bridge.clearHighlights();
        return {
          success: true,
          message: 'All highlights cleared',
        };
      },
    }),
  };
}

export type LocationTools = ReturnType<typeof createLocationTools>;
