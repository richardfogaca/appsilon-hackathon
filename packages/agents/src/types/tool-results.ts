/**
 * Tool Result Types
 *
 * Structured result types for all agent tools.
 * All tools return typed objects with success flags, counts, and data.
 */

import type {
  ComponentDescriptor,
  NavigationNode,
  DashboardContext,
  ComponentMatch,
  ActionResult,
  DataResult,
  DataSchema,
  ActionDescriptor,
} from '@shiny-ai/bridge';

// =============================================================================
// Introspection Tool Results
// =============================================================================

/**
 * Result from getComponents tool.
 */
export interface GetComponentsResult {
  /** Total count of matching components */
  count: number;
  /** Array of component descriptors */
  components: ComponentDescriptor[];
}

/**
 * Result from getCurrentContext tool.
 */
export interface GetCurrentContextResult {
  /** Current page/tab path */
  currentPage: string;
  /** Number of visible components on current page */
  visibleComponentCount: number;
  /** Number of active filters */
  activeFilterCount: number;
  /** Full context object */
  context: DashboardContext;
}

/**
 * Result from getDataSchema tool.
 */
export interface GetDataSchemaResult {
  /** Whether data queries are supported */
  supported: boolean;
  /** Schema if available, null otherwise */
  schema: DataSchema | null;
}

// =============================================================================
// Navigation Tool Results
// =============================================================================

/**
 * Result from getNavigationTree tool.
 */
export interface GetNavigationTreeResult {
  /** Total count of navigation nodes */
  count: number;
  /** Navigation tree structure */
  tree: NavigationNode[];
}

/**
 * Result from navigateTo tool.
 */
export interface NavigateToResult {
  /** Whether navigation was successful */
  success: boolean;
  /** New path after navigation, or null if failed */
  newPath: string | null;
  /** Error message if navigation failed */
  error: string | null;
}

/**
 * Result from getCurrentPath tool.
 */
export interface GetCurrentPathResult {
  /** Current navigation path */
  path: string;
}

// =============================================================================
// Location Tool Results
// =============================================================================

/**
 * Result from searchComponents tool.
 */
export interface SearchComponentsResult {
  /** Number of matches found */
  found: number;
  /** Array of matching components with scores */
  matches: ComponentMatch[];
}

/**
 * Result from highlightElement tool.
 */
export interface HighlightElementResult {
  /** Whether the highlight was applied */
  success: boolean;
  /** Selector that was highlighted */
  selector: string;
  /** Human-readable message */
  message: string;
}

/**
 * Result from clearHighlights tool.
 */
export interface ClearHighlightsResult {
  /** Whether highlights were cleared */
  success: boolean;
}

/**
 * Result from scrollToElement tool.
 */
export interface ScrollToElementResult {
  /** Whether scroll was successful */
  success: boolean;
  /** Selector that was scrolled to */
  selector: string;
}

// =============================================================================
// Action Tool Results
// =============================================================================

/**
 * Result from getAvailableActions tool.
 */
export interface GetAvailableActionsResult {
  /** Whether actions are supported */
  supported: boolean;
  /** Number of available actions */
  count: number;
  /** List of action descriptors */
  actions: ActionDescriptor[];
}

/**
 * Result from executeAction tool.
 */
export interface ExecuteActionResult {
  /** Whether the action was executed successfully */
  success: boolean;
  /** Full action result from the bridge */
  result: ActionResult;
}

// =============================================================================
// Data Tool Results
// =============================================================================

/**
 * Result from queryData tool.
 */
export interface QueryDataResult {
  /** Whether data queries are supported */
  supported: boolean;
  /** Query result, null if not supported */
  result: DataResult | null;
  /** Number of rows returned */
  rowCount: number;
}
