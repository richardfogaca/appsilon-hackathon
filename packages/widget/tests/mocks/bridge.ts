/**
 * Mock DashboardBridge for testing
 */

import { vi } from 'vitest';
import type { DashboardBridge, CapabilityLevel, DashboardContext } from '@shiny-ai/bridge';

export function createMockBridge(): DashboardBridge {
  return {
    // Introspection
    introspect: vi.fn().mockResolvedValue({
      currentPath: '/',
      inputs: {},
      outputs: [],
      user: null,
    }),
    getComponents: vi.fn().mockResolvedValue([]),
    getNavigationStructure: vi.fn().mockResolvedValue([]),
    getCurrentContext: vi.fn().mockResolvedValue({
      currentPath: '/',
      visibleComponents: [],
      activeInputs: [],
      activeFilters: {},
    } satisfies DashboardContext),
    getCapabilityLevel: vi.fn().mockReturnValue(0 as CapabilityLevel),

    // Navigation
    navigateTo: vi.fn().mockResolvedValue({ success: true, path: '/' }),
    getCurrentPath: vi.fn().mockReturnValue('/'),
    searchNavigation: vi.fn().mockResolvedValue([]),

    // UI Manipulation
    highlightElement: vi.fn().mockResolvedValue(undefined),
    clearHighlights: vi.fn().mockResolvedValue(undefined),
    scrollToElement: vi.fn().mockResolvedValue(undefined),
    searchComponents: vi.fn().mockResolvedValue([]),

    // Actions
    supportsActions: vi.fn().mockReturnValue(false),
    getAvailableActions: vi.fn().mockResolvedValue([]),
    executeAction: vi.fn().mockResolvedValue({ success: false, error: 'Not supported' }),
    validateAction: vi.fn().mockResolvedValue({ valid: false, errors: [], warnings: [] }),

    // Data
    supportsDataQueries: vi.fn().mockReturnValue(false),
    getDataSchema: vi.fn().mockResolvedValue({ sources: [] }),
    queryData: vi.fn().mockResolvedValue({ data: [] }),

    // Events
    onEvent: vi.fn().mockReturnValue(() => {}),
  };
}
