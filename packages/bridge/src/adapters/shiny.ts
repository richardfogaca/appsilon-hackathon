/**
 * Shiny Adapter
 *
 * Implementation of DashboardBridge for R Shiny applications.
 * Provides discovery, navigation, and interaction capabilities for Shiny dashboards.
 */

import type {
  CapabilityLevel,
  DashboardState,
  ComponentDescriptor,
  NavigationNode,
  DashboardContext,
  NavigationResult,
  HighlightOptions,
  DashboardAction,
  ActionResult,
  ActionDescriptor,
  ActionParameterSchema,
  InputValue,
  OutputDescriptor,
  DashboardEventType,
  EventHandler,
  Unsubscribe,
  DataSchema,
  DataQuery,
  DataResult,
  ComponentMatch,
} from '../protocol/types';
import { BaseDashboardBridge, type BridgeConfig } from '../protocol/interface';
import type { DashboardManifest } from '../manifest/types';
import { mergeWithManifest, mergeNavigation } from '../manifest/merger';
import { discoverAllComponents } from '../shiny/components';
import { discoverNavigation, getCurrentTab, navigateToTab } from '../shiny/navigation';
import { discoverInputBindings, discoverOutputBindings, getInputValue } from '../shiny/bindings';
import { executeActionViaR } from '../shiny/messaging';
import {
  createHighlight,
  removeAllHighlights,
  injectHighlightStyles,
} from '../utils/highlight';
import { scrollToElement as scrollUtil } from '../utils/scroll';
import { querySelectorSafe, isVisible } from '../utils/dom';

// =============================================================================
// Types
// =============================================================================

/**
 * Configuration options for the Shiny adapter.
 */
export interface ShinyAdapterConfig extends BridgeConfig {
  /** Dashboard manifest for enhanced metadata (enables Level 1) */
  manifest?: DashboardManifest;
  /** Enable action execution via R backend (enables Level 2) */
  enableActions?: boolean;
  /** Timeout for action execution in milliseconds */
  actionTimeout?: number;
  /** Enable data query capability (enables Level 3) */
  enableDataQueries?: boolean;
  /** Data schema describing available data sources */
  dataSchema?: DataSchema;
}

// =============================================================================
// ShinyAdapter Implementation
// =============================================================================

/**
 * DashboardBridge implementation for R Shiny applications.
 *
 * @example
 * ```typescript
 * // Basic usage (Level 0)
 * const bridge = new ShinyAdapter();
 * const components = await bridge.getComponents();
 *
 * // With manifest (Level 1)
 * const bridge = new ShinyAdapter({ manifest: dashboardManifest });
 *
 * // With action support (Level 2)
 * const bridge = new ShinyAdapter({ enableActions: true });
 * ```
 */
export class ShinyAdapter extends BaseDashboardBridge {
  private manifest?: DashboardManifest;
  private actionsEnabled: boolean;
  private actionTimeout: number;
  private dataQueriesEnabled: boolean;
  private dataSchema?: DataSchema;
  private eventHandlers: Map<DashboardEventType, Set<EventHandler>>;
  private highlightStylesInjected = false;

  constructor(config: ShinyAdapterConfig = {}) {
    super(config);
    if (config.manifest !== undefined) {
      this.manifest = config.manifest;
    }
    this.actionsEnabled = config.enableActions ?? false;
    this.actionTimeout = config.actionTimeout ?? 5000;
    this.dataQueriesEnabled = config.enableDataQueries ?? false;
    if (config.dataSchema !== undefined) {
      this.dataSchema = config.dataSchema;
    }
    this.eventHandlers = new Map();
  }

  // ===========================================================================
  // Capability Level
  // ===========================================================================

  getCapabilityLevel(): CapabilityLevel {
    if (this.dataQueriesEnabled) {
      return 'level-3';
    }
    if (this.actionsEnabled) {
      return 'level-2';
    }
    if (this.manifest) {
      return 'level-1';
    }
    return 'level-0';
  }

  // ===========================================================================
  // Introspection
  // ===========================================================================

  async introspect(): Promise<DashboardState> {
    const currentPage = getCurrentTab();
    const inputs = this.collectInputValues();
    const outputs = this.collectOutputDescriptors();

    return {
      currentPage,
      inputs,
      outputs,
      timestamp: Date.now(),
    };
  }

  async getComponents(): Promise<ComponentDescriptor[]> {
    const discovered = discoverAllComponents();

    if (this.manifest) {
      return mergeWithManifest(discovered, this.manifest);
    }

    return discovered;
  }

  async getNavigationStructure(): Promise<NavigationNode[]> {
    const discovered = discoverNavigation();

    if (this.manifest) {
      return mergeNavigation(discovered, this.manifest);
    }

    return discovered;
  }

  async getCurrentContext(): Promise<DashboardContext> {
    const currentPage = getCurrentTab();
    const components = await this.getComponents();

    // Filter to only visible components
    const visibleComponents = components.filter((c) => {
      const el = querySelectorSafe(c.selector);
      return el ? isVisible(el) : false;
    });

    // Collect active filters (inputs with values)
    const activeFilters = this.collectActiveFilters();

    return {
      currentPage,
      visibleComponents,
      activeFilters,
    };
  }

  // ===========================================================================
  // Navigation
  // ===========================================================================

  async navigateTo(path: string): Promise<NavigationResult> {
    const success = await navigateToTab(path);

    if (success) {
      return {
        success: true,
        newPath: path,
      };
    }

    return {
      success: false,
      error: `Could not navigate to "${path}". Tab may not exist.`,
    };
  }

  getCurrentPath(): string {
    return getCurrentTab();
  }

  // ===========================================================================
  // UI Manipulation
  // ===========================================================================

  async highlightElement(selector: string, options?: HighlightOptions): Promise<void> {
    const element = querySelectorSafe(selector);
    if (!element) {
      this.log(`Element not found for selector: ${selector}`);
      return;
    }

    // Inject highlight styles if not already done
    if (!this.highlightStylesInjected) {
      injectHighlightStyles();
      this.highlightStylesInjected = true;
    }

    const highlightOptions: Partial<HighlightOptions> = {
      type: options?.type ?? 'pulse',
      color: options?.color ?? this.config.highlightColor,
      duration: options?.duration ?? this.config.highlightDuration,
    };
    if (options?.label !== undefined) {
      highlightOptions.label = options.label;
    }
    if (options?.labelPosition !== undefined) {
      highlightOptions.labelPosition = options.labelPosition;
    }

    createHighlight(element, highlightOptions);
  }

  async clearHighlights(): Promise<void> {
    removeAllHighlights();
  }

  async scrollToElement(selector: string): Promise<void> {
    const element = querySelectorSafe(selector);
    if (!element) {
      this.log(`Element not found for selector: ${selector}`);
      return;
    }

    // scrollUtil expects a selector string, not an element
    await scrollUtil(selector, { behavior: 'smooth', block: 'center' });
  }

  /**
   * Override searchComponents to search across ALL pages in the manifest.
   * This enables cross-page component discovery where the agent can find
   * components on pages the user isn't currently viewing.
   */
  async searchComponents(query: string): Promise<ComponentMatch[]> {
    // Get discovered components from current page
    const discoveredComponents = await this.getComponents();

    // Build a complete list of all components across all pages
    const allComponents: ComponentDescriptor[] = [...discoveredComponents];
    const discoveredIds = new Set(discoveredComponents.map((c) => c.id));

    // Add manifest components from other pages that weren't discovered
    if (this.manifest?.pages) {
      for (const page of this.manifest.pages) {
        if (page.components) {
          for (const mc of page.components) {
            // Skip if already discovered (namespace-aware: check both exact and suffix match)
            const isDiscovered = discoveredIds.has(mc.id) ||
              Array.from(discoveredIds).some((id) => id.endsWith(`-${mc.id}`));

            if (!isDiscovered) {
              // Create a ComponentDescriptor from the manifest component
              const component: ComponentDescriptor = {
                id: mc.id,
                type: mc.type ?? 'unknown',
                selector: `#${mc.id}`,
                page: page.id,
                label: mc.label,
              };
              if (mc.description !== undefined) {
                component.description = mc.description;
              }
              if (mc.dataBinding !== undefined) {
                component.dataBinding = mc.dataBinding;
              }
              allComponents.push(component);
            }
          }
        }
      }
    }

    // Use the parent class's fuzzy matching
    return this.fuzzyMatchComponents(allComponents, query);
  }

  // ===========================================================================
  // Actions
  // ===========================================================================

  supportsActions(): boolean {
    return this.actionsEnabled;
  }

  async getAvailableActions(): Promise<ActionDescriptor[]> {
    if (!this.actionsEnabled) {
      return [];
    }

    // If manifest has actions defined, convert and return them
    if (this.manifest?.actions) {
      return this.manifest.actions.map((action) => ({
        id: action.id,
        name: action.name,
        description: action.description,
        category: action.category ?? 'update',
        parameters: (action.parameters ?? []).map((p): ActionParameterSchema => {
          const param: ActionParameterSchema = {
            name: p.name,
            type: p.type === 'enum' ? 'string' : p.type,
            required: p.required,
            description: p.description ?? '',
          };
          if (p.enumValues !== undefined) {
            param.enumValues = p.enumValues;
          }
          if (p.default !== undefined) {
            param.default = p.default;
          }
          return param;
        }),
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      }));
    }

    // Fallback: return generic actions for common operations
    return [
      {
        id: 'navigate_to',
        name: 'Navigate to Page',
        description: 'Switch to a different page/tab in the dashboard',
        category: 'navigate',
        parameters: [{
          name: 'target',
          type: 'string',
          required: true,
          description: 'Target page ID or path',
        }],
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      },
      {
        id: 'set_filter',
        name: 'Set Filter',
        description: 'Apply a filter to the dashboard data',
        category: 'update',
        parameters: [
          {
            name: 'filterId',
            type: 'string',
            required: true,
            description: 'Filter input ID',
          },
          {
            name: 'value',
            type: 'string',
            required: true,
            description: 'Filter value to apply',
          },
        ],
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      },
      {
        id: 'set_date_range',
        name: 'Set Date Range',
        description: 'Set the date range filter',
        category: 'update',
        parameters: [
          {
            name: 'start',
            type: 'string',
            required: true,
            description: 'Start date (YYYY-MM-DD)',
          },
          {
            name: 'end',
            type: 'string',
            required: true,
            description: 'End date (YYYY-MM-DD)',
          },
        ],
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      },
      {
        id: 'reset_filters',
        name: 'Reset Filters',
        description: 'Reset all filters to default values',
        category: 'update',
        parameters: [],
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      },
      {
        id: 'export_csv',
        name: 'Export Data to CSV',
        description: 'Export the currently filtered data to a CSV file',
        category: 'configure',
        parameters: [],
        requiredLevel: 'level-2',
        requiresConfirmation: false,
      },
    ];
  }

  async executeAction(action: DashboardAction): Promise<ActionResult> {
    if (!this.actionsEnabled) {
      return {
        success: false,
        error: 'Actions not supported at current capability level',
      };
    }

    return executeActionViaR(action, { timeout: this.actionTimeout });
  }

  // ===========================================================================
  // Events
  // ===========================================================================

  onEvent(event: DashboardEventType, handler: EventHandler): Unsubscribe {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }

    this.eventHandlers.get(event)!.add(handler);

    return () => {
      const handlers = this.eventHandlers.get(event);
      if (handlers) {
        handlers.delete(handler);
      }
    };
  }

  // ===========================================================================
  // Data Queries (Level 3)
  // ===========================================================================

  supportsDataQueries(): boolean {
    return this.dataQueriesEnabled;
  }

  async getDataSchema(): Promise<DataSchema> {
    if (!this.dataQueriesEnabled || !this.dataSchema) {
      return { sources: [] };
    }
    return this.dataSchema;
  }

  async queryData(query: DataQuery): Promise<DataResult> {
    if (!this.dataQueriesEnabled) {
      return { data: [] };
    }

    const result = await executeActionViaR(
      {
        type: 'query_data',
        params: {
          source: query.source,
          select: query.select,
          filters: query.filters,
          groupBy: query.groupBy,
          orderBy: query.orderBy,
          limit: query.limit,
          offset: query.offset,
          aggregations: query.aggregations,
        },
      },
      { timeout: this.actionTimeout }
    );

    if (!result.success) {
      const errorResult: DataResult = { data: [] };
      if (result.error !== undefined) {
        errorResult.error = result.error;
      }
      return errorResult;
    }

    // Parse data if it's a JSON string from R
    const data = typeof result.data === 'string'
      ? JSON.parse(result.data)
      : (result.data as Record<string, unknown>[]) ?? [];

    const queryResult: DataResult = { data };
    const totalCount = (result as { totalCount?: number }).totalCount;
    if (totalCount !== undefined) {
      queryResult.totalCount = totalCount;
    }

    return queryResult;
  }

  // ===========================================================================
  // Helper Methods
  // ===========================================================================

  /**
   * Collects current input values from all Shiny inputs.
   */
  private collectInputValues(): Record<string, InputValue> {
    const inputs: Record<string, InputValue> = {};
    const bindings = discoverInputBindings();

    for (const binding of bindings) {
      const value = getInputValue(binding.id);
      inputs[binding.id] = {
        id: binding.id,
        type: this.mapBindingTypeToInputType(binding.bindingType),
        value,
      };
    }

    return inputs;
  }

  /**
   * Collects output descriptors from all Shiny outputs.
   */
  private collectOutputDescriptors(): OutputDescriptor[] {
    const outputs: OutputDescriptor[] = [];
    const bindings = discoverOutputBindings();

    for (const binding of bindings) {
      outputs.push({
        id: binding.id,
        type: this.mapBindingTypeToOutputType(binding.bindingType),
        visible: isVisible(binding.element),
      });
    }

    return outputs;
  }

  /**
   * Collects active filters (inputs with non-null values).
   */
  private collectActiveFilters(): Array<{ id: string; value: unknown; label?: string }> {
    const filters: Array<{ id: string; value: unknown; label?: string }> = [];
    const bindings = discoverInputBindings();

    for (const binding of bindings) {
      // Only include filter-type inputs
      if (!this.isFilterBinding(binding.bindingType)) {
        continue;
      }

      const value = getInputValue(binding.id);
      if (value !== null && value !== undefined && value !== '') {
        filters.push({
          id: binding.id,
          value,
        });
      }
    }

    return filters;
  }

  /**
   * Maps Shiny binding type to InputValue type.
   */
  private mapBindingTypeToInputType(
    bindingType: string
  ): 'select' | 'slider' | 'text' | 'date' | 'checkbox' | 'radio' | 'custom' {
    if (bindingType.includes('select')) return 'select';
    if (bindingType.includes('slider')) return 'slider';
    if (bindingType.includes('text') || bindingType.includes('numeric')) return 'text';
    if (bindingType.includes('date')) return 'date';
    if (bindingType.includes('checkbox')) return 'checkbox';
    if (bindingType.includes('radio')) return 'radio';
    return 'custom';
  }

  /**
   * Maps Shiny binding type to OutputDescriptor type.
   */
  private mapBindingTypeToOutputType(
    bindingType: string
  ): 'plot' | 'table' | 'text' | 'html' | 'image' | 'custom' {
    if (bindingType.includes('plot') || bindingType.includes('plotly')) return 'plot';
    if (bindingType.includes('table') || bindingType.includes('datatable')) return 'table';
    if (bindingType.includes('text') || bindingType.includes('verbatim')) return 'text';
    if (bindingType.includes('html') || bindingType.includes('ui')) return 'html';
    if (bindingType.includes('image')) return 'image';
    return 'custom';
  }

  /**
   * Checks if a binding type represents a filter.
   */
  private isFilterBinding(bindingType: string): boolean {
    const filterTypes = [
      'select',
      'slider',
      'date',
      'checkbox',
      'radio',
    ];
    return filterTypes.some((t) => bindingType.toLowerCase().includes(t));
  }
}
