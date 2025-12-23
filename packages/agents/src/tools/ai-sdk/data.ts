/**
 * Data query tools for AI SDK.
 * Handle data access and queries (Level 3).
 */

import { tool } from 'ai';
import { z } from 'zod';
import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Creates data-related tools.
 */
export function createDataTools(bridge: DashboardBridge) {
  return {
    /**
     * Get the schema of available data sources.
     */
    getDataSchema: tool({
      description:
        'Get the schema of available data sources including tables, fields, and their types. Use this to understand what data can be queried.',
      parameters: z.object({}),
      execute: async () => {
        if (!bridge.supportsDataQueries()) {
          return {
            supported: false,
            message: 'This dashboard does not support data queries',
            sources: [],
          };
        }
        const schema = await bridge.getDataSchema();
        return {
          supported: true,
          sources: schema.sources.map((source) => ({
            id: source.id,
            name: source.name,
            description: source.description,
            fields: source.fields.map((field) => ({
              name: field.name,
              type: field.type,
              description: field.description,
              filterable: field.filterable,
              aggregatable: field.aggregatable,
              possibleValues: field.possibleValues,
            })),
          })),
          relationships: schema.relationships,
        };
      },
    }),

    /**
     * Execute a data query.
     */
    queryData: tool({
      description:
        'Query the dashboard data to get specific information. Use this to answer questions about the data such as totals, averages, or filtered results.',
      parameters: z.object({
        source: z.string().describe('The data source to query (e.g., "sales", "orders", "customers")'),
        select: z.array(z.string()).describe('Fields to select (e.g., ["region", "revenue", "quantity"])'),
        filters: z
          .array(
            z.object({
              field: z.string().describe('Field to filter on'),
              operator: z
                .enum(['eq', 'neq', 'gt', 'lt', 'gte', 'lte', 'in', 'nin', 'contains', 'between'])
                .describe('Comparison operator'),
              value: z.unknown().describe('Value to compare against'),
            })
          )
          .optional()
          .describe('Optional filter conditions'),
        groupBy: z.array(z.string()).optional().describe('Optional fields to group by'),
        orderBy: z
          .array(
            z.object({
              field: z.string(),
              direction: z.enum(['asc', 'desc']),
            })
          )
          .optional()
          .describe('Optional ordering'),
        limit: z.number().optional().describe('Maximum number of rows to return'),
        aggregations: z
          .array(
            z.object({
              field: z.string(),
              function: z.enum(['sum', 'avg', 'min', 'max', 'count', 'distinct']),
              alias: z.string().optional(),
            })
          )
          .optional()
          .describe('Optional aggregation functions'),
      }),
      execute: async ({ source, select, filters, groupBy, orderBy, limit, aggregations }) => {
        if (!bridge.supportsDataQueries()) {
          return {
            success: false,
            error: 'This dashboard does not support data queries',
            data: [],
          };
        }

        // Build query object, only include optional properties if defined
        const query = {
          source,
          select,
          ...(filters !== undefined && filters.length > 0 && {
            filters: filters.map(f => ({
              field: f.field,
              operator: f.operator,
              value: f.value,
            })),
          }),
          ...(groupBy !== undefined && { groupBy }),
          ...(orderBy !== undefined && { orderBy }),
          ...(limit !== undefined && { limit }),
          ...(aggregations !== undefined && aggregations.length > 0 && {
            aggregations: aggregations.map(a => ({
              field: a.field,
              function: a.function,
              ...(a.alias !== undefined && { alias: a.alias }),
            })),
          }),
        };

        const result = await bridge.queryData(query);

        return {
          success: true,
          data: result.data,
          totalCount: result.totalCount,
          executionTime: result.metadata?.executionTime,
        };
      },
    }),
  };
}

export type DataTools = ReturnType<typeof createDataTools>;
