/**
 * Introspection tools for AI SDK.
 * Handle dashboard state and component discovery.
 */

import { tool } from 'ai';
import { z } from 'zod';
import type { DashboardBridge } from '@shiny-ai/bridge';

/**
 * Creates introspection-related tools.
 */
export function createIntrospectionTools(bridge: DashboardBridge) {
  return {
    /**
     * Get all UI components in the dashboard.
     */
    getComponents: tool({
      description:
        'Get all discoverable UI components in the dashboard including charts, tables, filters, and buttons. Use this to understand what elements are available.',
      parameters: z.object({}),
      execute: async () => {
        const components = await bridge.getComponents();
        return {
          components: components.map((comp) => ({
            id: comp.id,
            type: comp.type,
            subtype: comp.subtype,
            label: comp.label,
            description: comp.description,
            selector: comp.selector,
            page: comp.page,
            hasChildren: (comp.children?.length ?? 0) > 0,
          })),
        };
      },
    }),

    /**
     * Get the current dashboard context.
     */
    getCurrentContext: tool({
      description:
        'Get the current context including the active page, visible components, and active filters. Use this to understand what the user is currently viewing.',
      parameters: z.object({}),
      execute: async () => {
        const context = await bridge.getCurrentContext();
        return {
          currentPage: context.currentPage,
          visibleComponents: context.visibleComponents.map((comp) => ({
            id: comp.id,
            type: comp.type,
            label: comp.label,
          })),
          activeFilters: context.activeFilters.map((filter) => ({
            id: filter.id,
            value: filter.value,
            label: filter.label,
          })),
        };
      },
    }),

    /**
     * Get the full dashboard state snapshot.
     */
    introspect: tool({
      description:
        'Get a complete snapshot of the dashboard state including all inputs, outputs, and user context. Use this for comprehensive state awareness.',
      parameters: z.object({}),
      execute: async () => {
        const state = await bridge.introspect();
        return {
          currentPage: state.currentPage,
          inputs: Object.entries(state.inputs).map(([key, input]) => ({
            id: key,
            type: input.type,
            value: input.value,
            label: input.label,
          })),
          outputs: state.outputs.map((output) => ({
            id: output.id,
            type: output.type,
            visible: output.visible,
          })),
          user: state.user,
          timestamp: state.timestamp,
        };
      },
    }),

    /**
     * Get the capability level of the dashboard.
     */
    getCapabilityLevel: tool({
      description:
        'Get the capability level supported by this dashboard. Level 0 = basic, Level 1 = enhanced metadata, Level 2 = actions, Level 3 = data queries.',
      parameters: z.object({}),
      execute: async () => {
        const level = bridge.getCapabilityLevel();
        return {
          level,
          supportsActions: bridge.supportsActions(),
          supportsDataQueries: bridge.supportsDataQueries(),
        };
      },
    }),
  };
}

export type IntrospectionTools = ReturnType<typeof createIntrospectionTools>;
