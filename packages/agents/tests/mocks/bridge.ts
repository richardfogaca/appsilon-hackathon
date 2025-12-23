/**
 * Mock DashboardBridge Implementation
 *
 * Provides fully mocked DashboardBridge instances for testing.
 * All methods are vi.fn() mocks with sensible defaults.
 */

import { vi } from 'vitest';
import type {
  DashboardBridge,
  CapabilityLevel,
  DashboardState,
  ComponentDescriptor,
  NavigationNode,
  DashboardContext,
  NavigationResult,
  NavigationMatch,
  ComponentMatch,
  ActionDescriptor,
  ActionResult,
  ValidationResult,
  DataSchema,
  DataResult,
  Unsubscribe,
} from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

// =============================================================================
// Sample Data
// =============================================================================

const sampleComponents: ComponentDescriptor[] = [
  {
    id: 'revenue_chart',
    type: 'chart',
    subtype: 'line',
    label: 'Revenue Trend',
    description: 'Monthly revenue over time',
    selector: '#revenue_chart',
    page: '/dashboard',
  },
  {
    id: 'date_filter',
    type: 'filter',
    subtype: 'daterange',
    label: 'Date Range',
    description: 'Filter by date range',
    selector: '#date_filter',
    page: '/dashboard',
  },
  {
    id: 'sales_table',
    type: 'table',
    subtype: 'datatable',
    label: 'Sales Data',
    description: 'Detailed sales transactions',
    selector: '#sales_table',
    page: '/dashboard',
  },
];

const sampleNavigation: NavigationNode[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    type: 'page',
    description: 'Main dashboard view',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    path: '/analytics',
    type: 'page',
    description: 'Detailed analytics',
    children: [
      {
        id: 'regional',
        label: 'Regional',
        path: '/analytics/regional',
        type: 'tab',
        description: 'Regional breakdown',
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    type: 'page',
    description: 'Application settings',
  },
];

// =============================================================================
// Runtime Context Helper
// =============================================================================

/**
 * Creates a RuntimeContext-like object that provides bridge access.
 */
export function createRuntimeContext(bridge: DashboardBridge): BridgeRuntimeContext {
  const store = new Map<string, unknown>([['bridge', bridge]]);
  return {
    get: (key: string) => store.get(key),
  };
}

// =============================================================================
// Mock Bridge Factory
// =============================================================================

/**
 * Creates a fully mocked DashboardBridge for testing.
 * All methods are vi.fn() mocks with sensible defaults.
 */
export function createMockBridge(
  overrides: Partial<DashboardBridge> = {}
): DashboardBridge {
  return {
    // Introspection (Level 0)
    introspect: vi.fn().mockResolvedValue({
      currentPage: '/dashboard',
      inputs: { date_filter: '2024-01' },
      outputs: [{ id: 'revenue_chart', type: 'chart' }],
      timestamp: Date.now(),
    } satisfies DashboardState),

    getComponents: vi.fn().mockResolvedValue(sampleComponents),

    getNavigationStructure: vi.fn().mockResolvedValue(sampleNavigation),

    getCurrentContext: vi.fn().mockResolvedValue({
      currentPage: '/dashboard',
      visibleComponents: sampleComponents.slice(0, 2),
      activeFilters: [{ id: 'date_filter', value: '2024-01', label: 'January 2024' }],
    } satisfies DashboardContext),

    getCapabilityLevel: vi.fn().mockReturnValue('level-0' as CapabilityLevel),

    // Navigation (Level 0)
    navigateTo: vi.fn().mockResolvedValue({
      success: true,
      newPath: '/dashboard',
    } satisfies NavigationResult),

    getCurrentPath: vi.fn().mockReturnValue('/dashboard'),

    searchNavigation: vi.fn().mockResolvedValue([] satisfies NavigationMatch[]),

    // UI Manipulation (Level 0)
    highlightElement: vi.fn().mockResolvedValue(undefined),
    clearHighlights: vi.fn().mockResolvedValue(undefined),
    scrollToElement: vi.fn().mockResolvedValue(undefined),
    searchComponents: vi.fn().mockResolvedValue([] satisfies ComponentMatch[]),

    // Actions (Level 2)
    supportsActions: vi.fn().mockReturnValue(false),
    getAvailableActions: vi.fn().mockResolvedValue([] satisfies ActionDescriptor[]),
    executeAction: vi.fn().mockResolvedValue({
      success: false,
      error: 'Actions not supported at current capability level',
    } satisfies ActionResult),
    validateAction: vi.fn().mockResolvedValue({
      valid: false,
      errors: [{ field: '', message: 'Not supported', code: 'UNSUPPORTED' }],
      warnings: [],
    } satisfies ValidationResult),

    // Data (Level 3)
    supportsDataQueries: vi.fn().mockReturnValue(false),
    getDataSchema: vi.fn().mockResolvedValue({ sources: [] } satisfies DataSchema),
    queryData: vi.fn().mockResolvedValue({ data: [] } satisfies DataResult),

    // Events
    onEvent: vi.fn().mockReturnValue((() => {}) as Unsubscribe),

    ...overrides,
  };
}

/**
 * Creates a mock bridge with Level 2 action support enabled.
 */
export function createLevel2MockBridge(): DashboardBridge {
  const sampleActions: ActionDescriptor[] = [
    {
      id: 'set_filter',
      name: 'Set Filter',
      description: 'Apply a filter value to a filter component',
      category: 'update',
      parameters: [
        {
          name: 'filterId',
          type: 'string',
          required: true,
          description: 'The ID of the filter to update',
        },
        {
          name: 'value',
          type: 'string',
          required: true,
          description: 'The value to set',
        },
      ],
      requiredLevel: 'level-2',
      requiresConfirmation: false,
    },
    {
      id: 'create_chart',
      name: 'Create Chart',
      description: 'Create a new chart visualization',
      category: 'create',
      parameters: [
        {
          name: 'chartType',
          type: 'string',
          required: true,
          description: 'Type of chart (line, bar, pie)',
        },
        {
          name: 'dataSource',
          type: 'string',
          required: true,
          description: 'Data source ID',
        },
      ],
      requiredLevel: 'level-2',
      requiresConfirmation: true,
    },
  ];

  return createMockBridge({
    getCapabilityLevel: vi.fn().mockReturnValue('level-2' as CapabilityLevel),
    supportsActions: vi.fn().mockReturnValue(true),
    getAvailableActions: vi.fn().mockResolvedValue(sampleActions),
    executeAction: vi.fn().mockResolvedValue({
      success: true,
      message: 'Action executed successfully',
    } satisfies ActionResult),
    validateAction: vi.fn().mockResolvedValue({
      valid: true,
      errors: [],
      warnings: [],
    } satisfies ValidationResult),
  });
}

/**
 * Creates a mock bridge with Level 3 data query support enabled.
 */
export function createLevel3MockBridge(): DashboardBridge {
  const sampleSchema: DataSchema = {
    sources: [
      {
        id: 'sales_data',
        name: 'Sales Transactions',
        description: 'All completed sales transactions',
        fields: [
          {
            name: 'date',
            type: 'date',
            description: 'Transaction date',
            filterable: true,
          },
          {
            name: 'revenue',
            type: 'number',
            description: 'Revenue amount in USD',
            aggregatable: true,
          },
          {
            name: 'region',
            type: 'string',
            description: 'Geographic region',
            filterable: true,
            possibleValues: ['AMER', 'EMEA', 'APAC'],
          },
          {
            name: 'product',
            type: 'string',
            description: 'Product category',
            filterable: true,
          },
        ],
      },
    ],
  };

  const sampleData: DataResult = {
    data: [
      { date: '2024-01-01', revenue: 10000, region: 'AMER', product: 'Widget' },
      { date: '2024-01-02', revenue: 12000, region: 'EMEA', product: 'Gadget' },
      { date: '2024-01-03', revenue: 8000, region: 'APAC', product: 'Widget' },
    ],
    totalCount: 3,
    metadata: { executionTime: 45 },
  };

  const level2Bridge = createLevel2MockBridge();

  return {
    ...level2Bridge,
    getCapabilityLevel: vi.fn().mockReturnValue('level-3' as CapabilityLevel),
    supportsDataQueries: vi.fn().mockReturnValue(true),
    getDataSchema: vi.fn().mockResolvedValue(sampleSchema),
    queryData: vi.fn().mockResolvedValue(sampleData),
  };
}

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Helper to get typed mock function for easier assertion.
 */
export function getMock<T extends (...args: unknown[]) => unknown>(
  fn: T
): ReturnType<typeof vi.fn<Parameters<T>, ReturnType<T>>> {
  return fn as ReturnType<typeof vi.fn<Parameters<T>, ReturnType<T>>>;
}
