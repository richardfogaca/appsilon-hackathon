/**
 * @shiny-ai/bridge
 *
 * Platform-agnostic dashboard bridge protocol for AI assistants.
 * This package provides the core types, interfaces, and utilities for
 * connecting AI assistants to any dashboard platform.
 */

// =============================================================================
// Protocol Types
// =============================================================================

export type {
  // Capability levels
  CapabilityLevel,

  // Dashboard state
  DashboardState,
  InputValue,
  OutputDescriptor,
  UserContext,
  DashboardContext,

  // Components
  ComponentType,
  ComponentDescriptor,
  ComponentMatch,

  // Navigation
  NavigationNode,
  NavigationResult,
  NavigationMatch,

  // UI Manipulation
  HighlightType,
  HighlightOptions,

  // Actions (Level 2)
  ActionDescriptor,
  ActionParameterSchema,
  DashboardAction,
  ActionResult,
  ValidationResult,
  ValidationError,
  ValidationWarning,

  // Data (Level 3)
  DataSchema,
  DataSourceDescriptor,
  DataFieldDescriptor,
  DataRelationship,
  DataQuery,
  QueryFilter,
  QueryOrderBy,
  QueryAggregation,
  DataResult,

  // Events
  DashboardEventType,
  DashboardEvent,
  EventHandler,
  Unsubscribe,
} from './protocol/types';

// =============================================================================
// Protocol Interfaces
// =============================================================================

export type { DashboardBridge, BridgeConfig } from './protocol/interface';
export { BaseDashboardBridge } from './protocol/interface';

// =============================================================================
// DOM Utilities
// =============================================================================

export {
  waitForElement,
  isVisible,
  getElementRect,
  generateSelector,
  findLabelFor,
  querySelectorSafe,
  querySelectorAllSafe,
  getScrollableAncestor,
  matchesCriteria,
  getCleanTextContent,
} from './utils/dom';

// =============================================================================
// Scroll Utilities
// =============================================================================

export type { ScrollOptions } from './utils/scroll';

export {
  scrollToElement,
  isInViewport,
  isPartiallyInViewport,
  getScrollParent,
  scrollIntoViewIfNeeded,
  getScrollPosition,
  scrollTo,
  scrollBy,
  getVisibleArea,
} from './utils/scroll';

// =============================================================================
// Highlight Utilities
// =============================================================================

export type { HighlightOverlay } from './utils/highlight';

export {
  createHighlight,
  removeHighlight,
  removeAllHighlights,
  updateHighlightPosition,
  getActiveHighlights,
  hasHighlight,
  getHighlightFor,
  injectHighlightStyles,
  removeHighlightStyles,
} from './utils/highlight';

// =============================================================================
// Manifest Module
// =============================================================================

// Types
export type {
  DashboardManifest,
  GlossaryEntry,
  ManifestComponent,
  ManifestDataBinding,
  ManifestPage,
  ManifestNavigationNode,
  ManifestDataSource,
  ManifestDataField,
  ManifestAction,
  ManifestActionParameter,
  ComponentGroup,
  ManifestLoadOptions,
  ManifestLoadResult,
  ManifestLoadSuccess,
  ManifestLoadError,
  ManifestValidationResult,
  ManifestValidationError,
} from './manifest';

// Type Guards
export {
  isGlossaryEntry,
  isManifestComponent,
  isManifestPage,
  isManifestNavigationNode,
  isManifestDataSource,
  isManifestAction,
  isComponentGroup,
  isDashboardManifest,
} from './manifest';

// Loader & Validator
export { loadManifest, validateManifest } from './manifest';

// Glossary Utilities
export { lookupTerm, searchGlossary, getRelatedTerms } from './manifest';

// Merger Utilities
export { mergeWithManifest, mergeComponent, mergeNavigation } from './manifest';

// =============================================================================
// Adapters Module
// =============================================================================

// Types
export type { ShinyAdapterConfig, Platform, AdapterOptions } from './adapters';

// Adapters
export { ShinyAdapter, detectPlatform, createAdapter } from './adapters';

// =============================================================================
// Shiny Utilities Module
// =============================================================================

// Types
export type {
  ShinyBinding,
  SetInputOptions,
  ShinyNavigationType,
  ExecuteActionOptions,
  ActionChannel,
} from './shiny';

// Bindings
export {
  isShinyAvailable,
  isShinyInitialized,
  discoverInputBindings,
  discoverOutputBindings,
  getInputValue,
  setInputValue,
} from './shiny';

// Component Classification
export {
  classifyInputType,
  classifyOutputType,
  detectChartLibrary,
  bindingToDescriptor,
  discoverAllComponents,
} from './shiny';

// Navigation
export {
  detectNavigationType,
  discoverNavigation,
  getCurrentTab,
  navigateToTab,
  findTabInputId,
} from './shiny';

// Messaging
export {
  AI_ACTION_INPUT,
  AI_RESULT_MESSAGE,
  sendToR,
  registerMessageHandler,
  executeActionViaR,
  createActionChannel,
} from './shiny';
