/**
 * Request Validation Schemas
 *
 * Zod schemas for validating API requests.
 */

import { z } from 'zod';

/**
 * Message content part schemas for multimodal messages
 */
export const textContentPartSchema = z.object({
  type: z.literal('text'),
  text: z.string(),
});

export const imageContentPartSchema = z.object({
  type: z.literal('image_url'),
  image_url: z.object({
    url: z.string(),
  }),
});

export const messageContentPartSchema = z.union([
  textContentPartSchema,
  imageContentPartSchema,
]);

/**
 * Message schema - supports both string and array content for multimodal
 */
export const messageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system', 'tool']),
  content: z.union([z.string(), z.array(messageContentPartSchema)]),
  tool_call_id: z.string().optional(),
  tool_calls: z
    .array(
      z.object({
        id: z.string(),
        type: z.literal('function'),
        function: z.object({
          name: z.string(),
          arguments: z.string(),
        }),
      })
    )
    .optional(),
});

/**
 * Component descriptor schema
 */
export const componentDescriptorSchema = z.object({
  id: z.string(),
  type: z.enum([
    'chart',
    'table',
    'filter',
    'input',
    'button',
    'text',
    'container',
    'navigation',
    'unknown',
  ]),
  subtype: z.string().optional(),
  label: z.string().optional(),
  description: z.string().optional(),
  selector: z.string(),
  page: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});

/**
 * Filter state schema
 */
export const filterStateSchema = z.object({
  id: z.string(),
  value: z.unknown().default(null),
  label: z.string().optional(),
});

/**
 * Action descriptor schema
 */
export const actionDescriptorSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  category: z.string().optional(), // Accept any category string
  parameters: z.array(z.unknown()).optional(),
  requiresConfirmation: z.boolean().optional(),
  requiredLevel: z.string().optional(),
});

/**
 * Data schema schema
 */
export const dataSchemaSchema = z.object({
  sources: z.array(z.unknown()).optional(),
});

/**
 * Dashboard context schema
 * Note: Accepts both 'currentPage' and 'currentPath' for widget compatibility
 * Note: Accepts activeFilters as either array or object for widget compatibility
 */
export const dashboardContextSchema = z
  .object({
    currentPage: z.string().optional(),
    currentPath: z.string().optional(),
    visibleComponents: z.array(componentDescriptorSchema).optional().default([]),
    // Accept both array and object formats for activeFilters
    activeFilters: z.union([
      z.array(filterStateSchema),
      z.record(z.unknown()),
    ]).optional().default([]),
    availableActions: z.array(actionDescriptorSchema).optional(),
    dataSchema: dataSchemaSchema.optional(),
    manifestId: z.string().optional(),
    user: z
      .object({
        id: z.string(),
        role: z.string().optional(),
      })
      .optional(),
  })
  .transform((data) => {
    // Normalize activeFilters from object to array if needed
    let normalizedFilters: Array<{ id: string; value?: unknown; label?: string }> = [];
    if (Array.isArray(data.activeFilters)) {
      normalizedFilters = data.activeFilters as Array<{ id: string; value?: unknown; label?: string }>;
    } else if (data.activeFilters && typeof data.activeFilters === 'object') {
      normalizedFilters = Object.entries(data.activeFilters).map(([id, value]) => ({
        id,
        value,
      }));
    }

    return {
      // Normalize currentPath to currentPage
      currentPage: data.currentPage ?? data.currentPath ?? 'unknown',
      visibleComponents: data.visibleComponents ?? [],
      activeFilters: normalizedFilters,
      availableActions: data.availableActions,
      dataSchema: data.dataSchema,
      manifestId: data.manifestId,
      user: data.user,
    };
  });

/**
 * Chat config schema
 */
export const chatConfigSchema = z
  .object({
    model: z.string().optional(),
    temperature: z.number().min(0).max(2).optional(),
    maxTokens: z.number().positive().optional(),
    features: z
      .object({
        navigation: z.boolean().optional(),
        highlighting: z.boolean().optional(),
        actions: z.boolean().optional(),
        dataQueries: z.boolean().optional(),
      })
      .optional(),
  })
  .optional();

/**
 * Chat request schema
 */
export const chatRequestSchema = z.object({
  messages: z.array(messageSchema).min(1),
  dashboardContext: dashboardContextSchema.optional(),
  config: chatConfigSchema,
});

/**
 * Tool result request schema
 */
export const toolResultRequestSchema = z.object({
  toolCallId: z.string(),
  result: z.unknown(),
});

export type ChatRequestInput = z.infer<typeof chatRequestSchema>;
export type ToolResultRequestInput = z.infer<typeof toolResultRequestSchema>;
