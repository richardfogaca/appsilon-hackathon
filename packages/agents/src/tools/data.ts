/**
 * Data Tools
 *
 * Tools for querying dashboard data (Level 3).
 * - queryDataTool: Query underlying data
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type { DataQuery } from '@shiny-ai/bridge';
import type { QueryDataResult } from '../types/tool-results';
import { getBridge } from './bridge-context';

// =============================================================================
// queryDataTool
// =============================================================================

/**
 * Query data from the dashboard's data sources.
 * Only available at Level 3 capability.
 */
export const queryDataTool = createTool({
  id: 'queryData',
  description:
    'Query data from the dashboard\'s data sources. Supports filtering, aggregation, and grouping. Only available at Level 3 capability.',
  inputSchema: z.object({
    source: z.string().describe('The data source ID to query'),
    select: z
      .array(z.string())
      .optional()
      .describe('Fields to select (defaults to all)'),
    filters: z
      .array(
        z.object({
          field: z.string().describe('Field name to filter on'),
          operator: z
            .enum(['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'contains', 'in'])
            .describe('Filter operator'),
          value: z.unknown().describe('Value to filter by'),
        })
      )
      .optional()
      .describe('Filters to apply to the query'),
    aggregations: z
      .array(
        z.object({
          field: z.string().describe('Field name to aggregate'),
          operation: z
            .enum(['sum', 'avg', 'min', 'max', 'count'])
            .describe('Aggregation operation'),
          alias: z.string().optional().describe('Alias for the aggregated field'),
        })
      )
      .optional()
      .describe('Aggregations to compute'),
    groupBy: z
      .array(z.string())
      .optional()
      .describe('Fields to group by'),
    orderBy: z
      .array(
        z.object({
          field: z.string().describe('Field name to order by'),
          direction: z.enum(['asc', 'desc']).optional(),
        })
      )
      .optional()
      .describe('Fields to order by'),
    limit: z.number().optional().describe('Maximum number of rows to return'),
    offset: z.number().optional().describe('Number of rows to skip'),
  }),
  outputSchema: z.object({
    supported: z.boolean().describe('Whether data queries are supported'),
    result: z
      .object({
        data: z.array(z.record(z.unknown())),
        totalCount: z.number().optional(),
        metadata: z.record(z.unknown()).optional(),
      })
      .nullable()
      .describe('Query result, null if not supported'),
    rowCount: z.number().describe('Number of rows returned'),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { source, select, filters, aggregations, groupBy, orderBy, limit, offset } =
      context;

    const supported = bridge.supportsDataQueries();

    if (!supported) {
      return {
        supported: false,
        result: null,
        rowCount: 0,
      } satisfies QueryDataResult;
    }

    // Build query object - only include defined properties
    const query: DataQuery = {
      source,
      select: select ?? ['*'],
    };
    if (filters) {
      query.filters = filters.map((f) => {
        // Map 'ne' to 'neq' for bridge compatibility
        const operator = f.operator === 'ne' ? 'neq' : f.operator;
        return {
          field: f.field,
          operator: operator as 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'nin' | 'contains' | 'between',
          value: f.value,
        };
      });
    }
    if (aggregations) {
      query.aggregations = aggregations.map((a) => {
        const agg: { field: string; function: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'distinct'; alias?: string } = {
          field: a.field,
          function: a.operation,
        };
        if (a.alias) agg.alias = a.alias;
        return agg;
      });
    }
    if (groupBy) query.groupBy = groupBy;
    if (orderBy) {
      query.orderBy = orderBy.map((o) => ({
        field: o.field,
        direction: o.direction ?? 'asc',
      }));
    }
    if (limit !== undefined) query.limit = limit;
    if (offset !== undefined) query.offset = offset;

    const result = await bridge.queryData(query);

    return {
      supported: true,
      result,
      rowCount: Array.isArray(result.data) ? result.data.length : 0,
    } satisfies QueryDataResult;
  },
});
