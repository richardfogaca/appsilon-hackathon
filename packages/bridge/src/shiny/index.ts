/**
 * Shiny Utilities Module
 *
 * Low-level utilities for interacting with R Shiny applications.
 * Most users should use the ShinyAdapter instead of these directly.
 */

// Bindings
export type { ShinyBinding, SetInputOptions } from './bindings';
export {
  isShinyAvailable,
  isShinyInitialized,
  discoverInputBindings,
  discoverOutputBindings,
  getInputValue,
  setInputValue,
} from './bindings';

// Component Classification
export {
  classifyInputType,
  classifyOutputType,
  detectChartLibrary,
  bindingToDescriptor,
  discoverAllComponents,
} from './components';

// Navigation
export type { ShinyNavigationType } from './navigation';
export {
  detectNavigationType,
  discoverNavigation,
  getCurrentTab,
  navigateToTab,
  findTabInputId,
} from './navigation';

// Messaging
export type { ExecuteActionOptions, ActionChannel } from './messaging';
export {
  AI_ACTION_INPUT,
  AI_RESULT_MESSAGE,
  sendToR,
  registerMessageHandler,
  executeActionViaR,
  createActionChannel,
} from './messaging';
