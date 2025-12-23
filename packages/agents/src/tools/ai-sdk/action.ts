/**
 * Action tools for AI SDK.
 * Handle dashboard action execution (Level 2).
 */

import { tool } from 'ai';
import { z } from 'zod';
import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Creates action-related tools.
 */
export function createActionTools(bridge: DashboardBridge) {
  return {
    /**
     * Get list of available actions.
     */
    getAvailableActions: tool({
      description:
        'Get a list of all actions that can be executed on the dashboard. Use this to understand what operations are possible.',
      parameters: z.object({}),
      execute: async () => {
        if (!bridge.supportsActions()) {
          return {
            supported: false,
            message: 'This dashboard does not support action execution',
            actions: [],
          };
        }
        const actions = await bridge.getAvailableActions();
        return {
          supported: true,
          actions: actions.map((action) => ({
            id: action.id,
            name: action.name,
            description: action.description,
            category: action.category,
            requiresConfirmation: action.requiresConfirmation,
            parameters: action.parameters.map((param) => ({
              name: param.name,
              type: param.type,
              required: param.required,
              description: param.description,
              enumValues: param.enumValues,
            })),
          })),
        };
      },
    }),

    /**
     * Execute an action on the dashboard.
     */
    executeAction: tool({
      description:
        'Execute an action on the dashboard such as setting a filter value, clicking a button, or changing a configuration. Use this to make changes to the dashboard state.',
      parameters: z.object({
        actionType: z.string().describe('The action type/ID to execute (e.g., "setFilter", "refreshData", "exportReport")'),
        params: z
          .record(z.unknown())
          .describe('Parameters for the action as key-value pairs'),
        targetComponent: z
          .string()
          .optional()
          .describe('Optional: the ID of the component to target with this action'),
      }),
      execute: async ({ actionType, params, targetComponent }) => {
        if (!bridge.supportsActions()) {
          return {
            success: false,
            error: 'This dashboard does not support action execution',
          };
        }

        // Build action object, only include targetComponent if defined
        const action = {
          type: actionType,
          params,
          ...(targetComponent !== undefined && { targetComponent }),
        };

        // First validate the action
        const validation = await bridge.validateAction(action);

        if (!validation.valid) {
          return {
            success: false,
            error: 'Action validation failed',
            validationErrors: validation.errors,
          };
        }

        // Execute the action
        const result = await bridge.executeAction(action);

        if (result.requiresConfirmation) {
          return {
            success: false,
            requiresConfirmation: true,
            confirmationMessage: result.confirmationMessage,
          };
        }

        return {
          success: result.success,
          message: result.message,
          error: result.error,
          data: result.data,
        };
      },
    }),
  };
}

export type ActionTools = ReturnType<typeof createActionTools>;
