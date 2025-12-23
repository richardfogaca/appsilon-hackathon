/**
 * Introspection Tools
 *
 * Tools for discovering and understanding dashboard components.
 * - getComponentsTool: List available UI components
 * - getCurrentContextTool: Get current page, filters, selection
 * - getDataSchemaTool: Get available data fields (Level 3)
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type {
  GetComponentsResult,
  GetCurrentContextResult,
  GetDataSchemaResult,
} from '../types/tool-results';
import { getBridge } from './bridge-context';

// =============================================================================
// getComponentsTool
// =============================================================================

/**
 * List available UI components in the dashboard.
 * Supports filtering by type and page, with optional result limiting.
 */
export const getComponentsTool = createTool({
  id: 'getComponents',
  description:
    'List available UI components in the dashboard. Use this to discover what charts, filters, tables, and inputs are available. You can filter by component type or page.',
  inputSchema: z.object({
    type: z
      .enum(['chart', 'filter', 'table', 'input'])
      .optional()
      .describe('Filter by component type'),
    page: z.string().optional().describe('Filter by page path'),
    limit: z
      .number()
      .optional()
      .describe('Maximum number of results to return'),
  }),
  outputSchema: z.object({
    count: z.number().describe('Total number of matching components'),
    components: z.array(
      z.object({
        id: z.string(),
        type: z.string(),
        subtype: z.string().optional(),
        label: z.string().optional(),
        description: z.string().optional(),
        selector: z.string().optional(),
        page: z.string().optional(),
      })
    ),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { type, page, limit } = context;

    let components = await bridge.getComponents();

    // Filter by type
    if (type) {
      components = components.filter((c) => c.type === type);
    }

    // Filter by page
    if (page) {
      components = components.filter((c) => c.page === page);
    }

    // Apply limit
    if (limit !== undefined) {
      components = components.slice(0, limit);
    }

    return {
      count: components.length,
      components,
    } satisfies GetComponentsResult;
  },
});

// =============================================================================
// getCurrentContextTool
// =============================================================================

/**
 * Get the current dashboard context including page, visible components, and filters.
 */
export const getCurrentContextTool = createTool({
  id: 'getCurrentContext',
  description:
    'Get the current dashboard context including the current page, visible components, and active filters. Use this to understand what the user is currently seeing.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    currentPage: z.string().describe('Current page/tab path'),
    visibleComponentCount: z
      .number()
      .describe('Number of visible components on current page'),
    activeFilterCount: z.number().describe('Number of active filters'),
    context: z.object({
      currentPage: z.string(),
      visibleComponents: z.array(z.unknown()),
      activeFilters: z.array(z.unknown()),
    }),
  }),
  execute: async ({ runtimeContext }) => {
    const bridge = getBridge(runtimeContext);

    const context = await bridge.getCurrentContext();

    return {
      currentPage: context.currentPage,
      visibleComponentCount: context.visibleComponents.length,
      activeFilterCount: context.activeFilters.length,
      context,
    } satisfies GetCurrentContextResult;
  },
});

// =============================================================================
// getDataSchemaTool
// =============================================================================

/**
 * Get the data schema describing available data sources and fields.
 * Only available at Level 3 capability.
 */
export const getDataSchemaTool = createTool({
  id: 'getDataSchema',
  description:
    'Get the data schema describing available data sources and fields. Use this to understand what data can be queried. Only available at Level 3 capability.',
  inputSchema: z.object({}),
  outputSchema: z.object({
    supported: z.boolean().describe('Whether data queries are supported'),
    schema: z
      .object({
        sources: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            description: z.string().optional(),
            fields: z.array(z.unknown()),
          })
        ),
      })
      .nullable()
      .describe('Schema if available, null otherwise'),
  }),
  execute: async ({ runtimeContext }) => {
    const bridge = getBridge(runtimeContext);

    const supported = bridge.supportsDataQueries();

    if (!supported) {
      return {
        supported: false,
        schema: null,
      } satisfies GetDataSchemaResult;
    }

    const schema = await bridge.getDataSchema();

    return {
      supported: true,
      schema,
    } satisfies GetDataSchemaResult;
  },
});
