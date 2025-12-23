/**
 * Action Tools
 *
 * Tools for executing dashboard actions (Level 2+).
 * - getAvailableActionsTool: List possible actions
 * - executeActionTool: Execute a dashboard action
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import type {
  GetAvailableActionsResult,
  ExecuteActionResult,
} from '../types/tool-results';
import { getBridge } from './bridge-context';

// =============================================================================
// getAvailableActionsTool
// =============================================================================

/**
 * List available actions that can be executed on the dashboard.
 * Only available at Level 2+ capability.
 */
export const getAvailableActionsTool = createTool({
  id: 'getAvailableActions',
  description:
    'List available action types that can be executed on the dashboard (e.g., set filter, update chart). Only available at Level 2+ capability.',
  inputSchema: z.object({
    category: z
      .enum(['create', 'update', 'delete', 'read'])
      .optional()
      .describe('Filter actions by category'),
  }),
  outputSchema: z.object({
    supported: z.boolean().describe('Whether actions are supported'),
    count: z.number().describe('Number of available actions'),
    actions: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string().optional(),
        category: z.string().optional(),
        parameters: z.array(
          z.object({
            name: z.string(),
            type: z.string(),
            required: z.boolean(),
            description: z.string().optional(),
          })
        ),
        requiredLevel: z.string().optional(),
        requiresConfirmation: z.boolean().optional(),
      })
    ),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { category } = context;

    const supported = bridge.supportsActions();

    if (!supported) {
      return {
        supported: false,
        count: 0,
        actions: [],
      } satisfies GetAvailableActionsResult;
    }

    let actions = await bridge.getAvailableActions();

    // Filter by category if specified
    if (category) {
      actions = actions.filter((a) => a.category === category);
    }

    return {
      supported: true,
      count: actions.length,
      actions,
    } satisfies GetAvailableActionsResult;
  },
});

// =============================================================================
// executeActionTool
// =============================================================================

/**
 * Execute an action on the dashboard.
 * Only available at Level 2+ capability.
 */
export const executeActionTool = createTool({
  id: 'executeAction',
  description:
    'Execute an action on the dashboard (e.g., set a filter value, create a chart). Only available at Level 2+ capability.',
  inputSchema: z.object({
    actionId: z.string().describe('The ID of the action to execute'),
    parameters: z
      .record(z.unknown())
      .describe('Parameters required by the action'),
    validate: z
      .boolean()
      .optional()
      .describe('Whether to validate the action before execution'),
  }),
  outputSchema: z.object({
    success: z.boolean().describe('Whether the action was executed successfully'),
    result: z.object({
      success: z.boolean(),
      message: z.string().optional(),
      error: z.string().optional(),
      data: z.unknown().optional(),
    }),
  }),
  execute: async ({ context, runtimeContext }) => {
    const bridge = getBridge(runtimeContext);
    const { actionId, parameters, validate } = context;

    const supported = bridge.supportsActions();

    if (!supported) {
      return {
        success: false,
        result: {
          success: false,
          error: 'Actions not supported at current capability level',
        },
      } satisfies ExecuteActionResult;
    }

    const action = {
      type: actionId,
      params: parameters,
    };

    // Validate if requested
    if (validate) {
      const validation = await bridge.validateAction(action);
      if (!validation.valid) {
        const errorMessages = validation.errors
          .map((e) => e.message)
          .join('; ');
        return {
          success: false,
          result: {
            success: false,
            error: errorMessages,
          },
        } satisfies ExecuteActionResult;
      }
    }

    const result = await bridge.executeAction(action);

    return {
      success: result.success,
      result,
    } satisfies ExecuteActionResult;
  },
});
