/**
 * Agent Tools
 *
 * Exports all Mastra tools for AI agent interaction with dashboards.
 */

// Introspection
export {
  getComponentsTool,
  getCurrentContextTool,
  getDataSchemaTool,
} from './introspection';

// Navigation
export {
  getNavigationTreeTool,
  navigateToTool,
  getCurrentPathTool,
} from './navigation';

// Location
export {
  searchComponentsTool,
  highlightElementTool,
  clearHighlightsTool,
  scrollToElementTool,
} from './location';

// Action
export { getAvailableActionsTool, executeActionTool } from './action';

// Data
export { queryDataTool } from './data';

// Context helpers
export { getBridge } from './bridge-context';
export type { BridgeRuntimeContext } from './bridge-context';
