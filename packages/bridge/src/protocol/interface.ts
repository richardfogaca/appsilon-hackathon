/**
 * DashboardBridge interface - the core contract for AI-dashboard interaction.
 * All platform adapters (Shiny, Streamlit, etc.) must implement this interface.
 */

import type {
  CapabilityLevel,
  DashboardState,
  ComponentDescriptor,
  NavigationNode,
  DashboardContext,
  NavigationResult,
  NavigationMatch,
  HighlightOptions,
  ComponentMatch,
  ActionDescriptor,
  DashboardAction,
  ActionResult,
  ValidationResult,
  DataSchema,
  DataQuery,
  DataResult,
  DashboardEventType,
  EventHandler,
  Unsubscribe,
} from './types';

/**
 * The main bridge interface that connects AI assistants to dashboards.
 *
 * This interface defines all operations an AI can perform on a dashboard,
 * organized by capability level:
 *
 * - Level 0: Basic introspection, navigation, and UI manipulation
 * - Level 1: Enhanced metadata (requires manifest)
 * - Level 2: Action execution (requires server-side handlers)
 * - Level 3: Deep data integration (requires data API)
 */
export interface DashboardBridge {
  // ===========================================================================
  // Introspection (Level 0)
  // ===========================================================================

  /**
   * Get a complete snapshot of the current dashboard state.
   * Includes current page, input values, visible outputs, and user context.
   */
  introspect(): Promise<DashboardState>;

  /**
   * Get all discoverable UI components in the dashboard.
   * Returns a flat or hierarchical list of component descriptors.
   */
  getComponents(): Promise<ComponentDescriptor[]>;

  /**
   * Get the navigation structure of the dashboard.
   * Returns pages, tabs, and sections as a tree structure.
   */
  getNavigationStructure(): Promise<NavigationNode[]>;

  /**
   * Get the current context for AI awareness.
   * Includes visible components and active filter states.
   */
  getCurrentContext(): Promise<DashboardContext>;

  /**
   * Get the capability level supported by this bridge implementation.
   */
  getCapabilityLevel(): CapabilityLevel;

  // ===========================================================================
  // Navigation (Level 0)
  // ===========================================================================

  /**
   * Navigate to a specific path in the dashboard.
   * @param path - The path or route to navigate to
   * @returns Result indicating success/failure and the new path
   */
  navigateTo(path: string): Promise<NavigationResult>;

  /**
   * Get the current navigation path.
   */
  getCurrentPath(): string;

  /**
   * Search for navigation destinations matching a query.
   * Supports fuzzy matching for natural language queries.
   * @param query - Search query (e.g., "sales dashboard", "settings")
   */
  searchNavigation(query: string): Promise<NavigationMatch[]>;

  // ===========================================================================
  // UI Manipulation (Level 0)
  // ===========================================================================

  /**
   * Highlight an element to draw user attention.
   * @param selector - CSS selector for the element to highlight
   * @param options - Visual styling options for the highlight
   */
  highlightElement(selector: string, options?: HighlightOptions): Promise<void>;

  /**
   * Remove all active highlights from the dashboard.
   */
  clearHighlights(): Promise<void>;

  /**
   * Scroll an element into view.
   * @param selector - CSS selector for the element to scroll to
   */
  scrollToElement(selector: string): Promise<void>;

  /**
   * Search for components matching a natural language query.
   * @param query - Search query (e.g., "revenue chart", "date filter")
   */
  searchComponents(query: string): Promise<ComponentMatch[]>;

  // ===========================================================================
  // Actions (Level 2)
  // ===========================================================================

  /**
   * Check if this bridge supports action execution.
   * Returns false for Level 0 and Level 1 implementations.
   */
  supportsActions(): boolean;

  /**
   * Get all actions available for execution.
   * Only returns results if supportsActions() is true.
   */
  getAvailableActions(): Promise<ActionDescriptor[]>;

  /**
   * Execute an action on the dashboard.
   * May require user confirmation for destructive operations.
   * @param action - The action to execute with parameters
   */
  executeAction(action: DashboardAction): Promise<ActionResult>;

  /**
   * Validate an action before execution.
   * Checks parameters, permissions, and preconditions.
   * @param action - The action to validate
   */
  validateAction(action: DashboardAction): Promise<ValidationResult>;

  // ===========================================================================
  // Data Access (Level 3)
  // ===========================================================================

  /**
   * Check if this bridge supports data queries.
   * Returns false for Level 0, 1, and 2 implementations.
   */
  supportsDataQueries(): boolean;

  /**
   * Get the schema of available data sources.
   * Only returns results if supportsDataQueries() is true.
   */
  getDataSchema(): Promise<DataSchema>;

  /**
   * Execute a data query against the dashboard's data sources.
   * @param query - The query specification
   */
  queryData(query: DataQuery): Promise<DataResult>;

  // ===========================================================================
  // Events
  // ===========================================================================

  /**
   * Subscribe to dashboard events.
   * @param event - The event type to subscribe to
   * @param handler - Callback function for event handling
   * @returns Unsubscribe function to remove the listener
   */
  onEvent(event: DashboardEventType, handler: EventHandler): Unsubscribe;
}

/**
 * Configuration options for bridge initialization.
 */
export interface BridgeConfig {
  /** Enable debug logging */
  debug?: boolean;
  /** Default highlight color */
  highlightColor?: string;
  /** Default highlight duration in ms */
  highlightDuration?: number;
  /** Timeout for async operations in ms */
  operationTimeout?: number;
}

/**
 * Abstract base class providing default implementations for optional methods.
 * Platform adapters can extend this class for convenience.
 */
export abstract class BaseDashboardBridge implements DashboardBridge {
  protected config: Required<BridgeConfig>;

  constructor(config: BridgeConfig = {}) {
    this.config = {
      debug: config.debug ?? false,
      highlightColor: config.highlightColor ?? '#3b82f6',
      highlightDuration: config.highlightDuration ?? 3000,
      operationTimeout: config.operationTimeout ?? 5000,
    };
  }

  // Abstract methods that must be implemented by platform adapters
  abstract introspect(): Promise<DashboardState>;
  abstract getComponents(): Promise<ComponentDescriptor[]>;
  abstract getNavigationStructure(): Promise<NavigationNode[]>;
  abstract getCurrentContext(): Promise<DashboardContext>;
  abstract getCapabilityLevel(): CapabilityLevel;
  abstract navigateTo(path: string): Promise<NavigationResult>;
  abstract getCurrentPath(): string;
  abstract highlightElement(
    selector: string,
    options?: HighlightOptions
  ): Promise<void>;
  abstract clearHighlights(): Promise<void>;
  abstract scrollToElement(selector: string): Promise<void>;
  abstract onEvent(
    event: DashboardEventType,
    handler: EventHandler
  ): Unsubscribe;

  // Default implementations for search (can be overridden)
  async searchNavigation(query: string): Promise<NavigationMatch[]> {
    const nodes = await this.getNavigationStructure();
    return this.fuzzyMatchNodes(nodes, query);
  }

  async searchComponents(query: string): Promise<ComponentMatch[]> {
    const components = await this.getComponents();
    return this.fuzzyMatchComponents(components, query);
  }

  // Level 2: Actions - default to not supported
  supportsActions(): boolean {
    return false;
  }

  async getAvailableActions(): Promise<ActionDescriptor[]> {
    return [];
  }

  async executeAction(_action: DashboardAction): Promise<ActionResult> {
    return {
      success: false,
      error: 'Actions not supported at current capability level',
    };
  }

  async validateAction(_action: DashboardAction): Promise<ValidationResult> {
    return {
      valid: false,
      errors: [
        {
          field: '',
          message: 'Actions not supported at current capability level',
          code: 'UNSUPPORTED_LEVEL',
        },
      ],
      warnings: [],
    };
  }

  // Level 3: Data - default to not supported
  supportsDataQueries(): boolean {
    return false;
  }

  async getDataSchema(): Promise<DataSchema> {
    return { sources: [] };
  }

  async queryData(_query: DataQuery): Promise<DataResult> {
    return { data: [] };
  }

  // Helper methods for fuzzy matching
  protected fuzzyMatchNodes(
    nodes: NavigationNode[],
    query: string
  ): NavigationMatch[] {
    const results: NavigationMatch[] = [];
    const lowerQuery = query.toLowerCase();

    const searchNode = (node: NavigationNode): void => {
      const labelMatch = node.label.toLowerCase().includes(lowerQuery);
      const descMatch = node.description?.toLowerCase().includes(lowerQuery);
      const pathMatch = node.path.toLowerCase().includes(lowerQuery);

      if (labelMatch || descMatch || pathMatch) {
        const isExact = node.label.toLowerCase() === lowerQuery;
        results.push({
          node,
          score: isExact ? 1.0 : labelMatch ? 0.8 : descMatch ? 0.6 : 0.4,
          matchType: isExact ? 'exact' : labelMatch ? 'partial' : 'fuzzy',
        });
      }

      node.children?.forEach(searchNode);
    };

    nodes.forEach(searchNode);
    return results.sort((a, b) => b.score - a.score);
  }

  protected fuzzyMatchComponents(
    components: ComponentDescriptor[],
    query: string
  ): ComponentMatch[] {
    const results: ComponentMatch[] = [];

    // Extract words from query (min 2 chars, alphanumeric only)
    const queryWords = query
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 2 && /^[a-z0-9]+$/.test(w));

    if (queryWords.length === 0) {
      return results;
    }

    const searchComponent = (component: ComponentDescriptor): void => {
      // Build searchable text from component
      const searchText = [
        component.label,
        component.description,
        component.id.replace(/[_-]/g, ' '),
        component.type,
        component.subtype,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      // Count word matches
      const matchedWords = queryWords.filter((w) => searchText.includes(w));
      const matchRatio = matchedWords.length / queryWords.length;

      // Require at least 40% word match
      if (matchRatio >= 0.4) {
        results.push({
          component,
          score: matchRatio,
          matchReason: `Matches ${matchedWords.length}/${queryWords.length} words: ${matchedWords.join(', ')}`,
        });
      }

      // Recurse into children
      if (component.children) {
        for (const child of component.children) {
          searchComponent(child);
        }
      }
    };

    for (const component of components) {
      searchComponent(component);
    }

    return results.sort((a, b) => b.score - a.score);
  }

  protected log(message: string, ...args: unknown[]): void {
    if (this.config.debug) {
      console.log(`[DashboardBridge] ${message}`, ...args);
    }
  }
}
