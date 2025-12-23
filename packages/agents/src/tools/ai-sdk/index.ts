/**
 * AI SDK tool factories.
 *
 * These factories create native Vercel AI SDK tools from a DashboardBridge instance.
 * Use these tools with generateText() or streamText() for multi-turn tool calling.
 */

export { createNavigationTools, type NavigationTools } from './navigation';
export { createLocationTools, type LocationTools } from './location';
export { createActionTools, type ActionTools } from './action';
export { createDataTools, type DataTools } from './data';
export { createIntrospectionTools, type IntrospectionTools } from './introspection';
export * from './types';

import type { DashboardBridge } from '@shiny-ai/bridge';
import { createNavigationTools } from './navigation';
import { createLocationTools } from './location';
import { createActionTools } from './action';
import { createDataTools } from './data';
import { createIntrospectionTools } from './introspection';

/**
 * All tools combined into a single object.
 */
export type AllTools = ReturnType<typeof createAllTools>;

/**
 * Creates all available tools from a bridge instance.
 */
export function createAllTools(bridge: DashboardBridge) {
  return {
    ...createIntrospectionTools(bridge),
    ...createNavigationTools(bridge),
    ...createLocationTools(bridge),
    ...createActionTools(bridge),
    ...createDataTools(bridge),
  };
}

/**
 * Tool categories for determining execution location.
 * Server-side tools can use dashboardContext data.
 * Client-side tools need actual bridge/DOM access.
 */
export const TOOL_CATEGORIES = {
  // Server-side: can execute from dashboardContext
  server: [
    'getComponents',
    'getCurrentContext',
    'introspect',
    'getCapabilityLevel',
    'getNavigationTree',
    'getCurrentPath',
    'searchNavigation',
    'searchComponents',
    'getAvailableActions',
    'getDataSchema',
  ],
  // Client-side: need bridge/DOM access
  client: [
    'navigateTo',
    'highlightElement',
    'scrollToElement',
    'clearHighlights',
    'executeAction',
    'queryData',
  ],
} as const;

/**
 * Check if a tool executes server-side or client-side.
 */
export function getToolCategory(toolName: string): 'server' | 'client' {
  if (TOOL_CATEGORIES.server.includes(toolName as (typeof TOOL_CATEGORIES.server)[number])) {
    return 'server';
  }
  return 'client';
}
