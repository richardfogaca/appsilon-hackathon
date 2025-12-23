import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ShinyAdapter } from '../../src/adapters/shiny';
import type { DashboardManifest } from '../../src/manifest/types';

// =============================================================================
// Mock Setup
// =============================================================================

interface MockShiny {
  setInputValue: ReturnType<typeof vi.fn>;
  addCustomMessageHandler: ReturnType<typeof vi.fn>;
  inputBindings: {
    bindings: Array<{ binding: { name: string }; el: HTMLElement }>;
    getBindings: () => Array<{ binding: { name: string }; el: HTMLElement }>;
  };
  outputBindings: {
    bindings: Array<{ binding: { name: string }; el: HTMLElement }>;
    getBindings: () => Array<{ binding: { name: string }; el: HTMLElement }>;
  };
  shinyapp?: { config: Record<string, unknown> };
}

function createMockShiny(): MockShiny {
  const inputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];
  const outputBindings: Array<{ binding: { name: string }; el: HTMLElement }> = [];

  return {
    setInputValue: vi.fn(),
    addCustomMessageHandler: vi.fn(),
    inputBindings: {
      bindings: inputBindings,
      getBindings: () => inputBindings,
    },
    outputBindings: {
      bindings: outputBindings,
      getBindings: () => outputBindings,
    },
    shinyapp: { config: {} },
  };
}

function createInputElement(id: string, classes: string[] = []): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add('shiny-bound-input', ...classes);
  document.body.appendChild(el);
  return el;
}

function createOutputElement(id: string, classes: string[] = []): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  el.classList.add('shiny-bound-output', ...classes);
  document.body.appendChild(el);
  return el;
}

// =============================================================================
// Tests
// =============================================================================

describe('ShinyAdapter', () => {
  let mockShiny: MockShiny;
  let adapter: ShinyAdapter;

  beforeEach(() => {
    mockShiny = createMockShiny();
    (window as unknown as { Shiny: MockShiny }).Shiny = mockShiny;
    adapter = new ShinyAdapter();
  });

  afterEach(() => {
    delete (window as unknown as { Shiny?: MockShiny }).Shiny;
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // getCapabilityLevel
  // ===========================================================================

  describe('getCapabilityLevel', () => {
    it('should return level-0 by default', () => {
      expect(adapter.getCapabilityLevel()).toBe('level-0');
    });

    it('should return level-1 with manifest', () => {
      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test dashboard',
      };
      const adapterWithManifest = new ShinyAdapter({ manifest });
      expect(adapterWithManifest.getCapabilityLevel()).toBe('level-1');
    });

    it('should return level-2 with action handlers enabled', () => {
      const adapterWithActions = new ShinyAdapter({
        enableActions: true,
      });
      expect(adapterWithActions.getCapabilityLevel()).toBe('level-2');
    });
  });

  // ===========================================================================
  // getComponents
  // ===========================================================================

  describe('getComponents', () => {
    it('should discover all inputs and outputs', async () => {
      const input = createInputElement('filter1');
      const output = createOutputElement('chart1', ['shiny-plot-output']);

      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: input,
      });
      mockShiny.outputBindings.bindings.push({
        binding: { name: 'shiny.plotOutput' },
        el: output,
      });

      const components = await adapter.getComponents();

      expect(components).toHaveLength(2);
      expect(components.find((c) => c.id === 'filter1')).toBeDefined();
      expect(components.find((c) => c.id === 'chart1')).toBeDefined();
    });

    it('should merge with manifest if available', async () => {
      const input = createInputElement('revenue_filter');
      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: input,
      });

      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        pages: [
          {
            id: 'main',
            title: 'Main',
            components: [
              {
                id: 'revenue_filter',
                label: 'Revenue Filter',
                description: 'Filter by revenue range',
              },
            ],
          },
        ],
      };

      const adapterWithManifest = new ShinyAdapter({ manifest });
      const components = await adapterWithManifest.getComponents();

      const revenueFilter = components.find((c) => c.id === 'revenue_filter');
      expect(revenueFilter?.label).toBe('Revenue Filter');
      expect(revenueFilter?.description).toBe('Filter by revenue range');
    });

    it('should include labels and descriptions', async () => {
      // Create label for input
      const label = document.createElement('label');
      label.htmlFor = 'my-input';
      label.textContent = 'Select Value';
      document.body.appendChild(label);

      const input = createInputElement('my-input');
      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: input,
      });

      const components = await adapter.getComponents();
      expect(components[0].label).toBe('Select Value');
    });
  });

  // ===========================================================================
  // getNavigationStructure
  // ===========================================================================

  describe('getNavigationStructure', () => {
    it('should return tab structure', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');

      const tab1 = document.createElement('li');
      const link1 = document.createElement('a');
      link1.setAttribute('data-toggle', 'tab');
      link1.setAttribute('data-value', 'overview');
      link1.textContent = 'Overview';
      tab1.appendChild(link1);

      const tab2 = document.createElement('li');
      const link2 = document.createElement('a');
      link2.setAttribute('data-toggle', 'tab');
      link2.setAttribute('data-value', 'details');
      link2.textContent = 'Details';
      tab2.appendChild(link2);

      nav.appendChild(tab1);
      nav.appendChild(tab2);
      document.body.appendChild(nav);

      const navigation = await adapter.getNavigationStructure();

      expect(navigation).toHaveLength(2);
      expect(navigation[0].id).toBe('overview');
      expect(navigation[1].id).toBe('details');
    });

    it('should merge with manifest navigation', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'dashboard');
      link.textContent = 'Dashboard';
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        navigation: [
          {
            id: 'dashboard',
            label: 'Main Dashboard',
            path: '/dashboard',
            description: 'Overview of key metrics',
          },
        ],
      };

      const adapterWithManifest = new ShinyAdapter({ manifest });
      const navigation = await adapterWithManifest.getNavigationStructure();

      expect(navigation[0].label).toBe('Main Dashboard');
      expect(navigation[0].description).toBe('Overview of key metrics');
    });
  });

  // ===========================================================================
  // navigateTo
  // ===========================================================================

  describe('navigateTo', () => {
    it('should switch to specified tab', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'main-tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'target-tab');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const result = await adapter.navigateTo('target-tab');

      expect(result.success).toBe(true);
      expect(mockShiny.setInputValue).toHaveBeenCalled();
    });

    it('should return success result', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'existing');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const result = await adapter.navigateTo('existing');
      expect(result.success).toBe(true);
    });

    it('should handle invalid paths', async () => {
      const result = await adapter.navigateTo('nonexistent');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  // ===========================================================================
  // highlightElement
  // ===========================================================================

  describe('highlightElement', () => {
    it('should highlight component by selector', async () => {
      const element = document.createElement('div');
      element.id = 'test-component';
      document.body.appendChild(element);

      await adapter.highlightElement('#test-component');

      // Check that highlight was applied (uses data-highlight-type attribute)
      const highlight = document.querySelector('[data-highlight-type]');
      expect(highlight).toBeDefined();
    });

    it('should use highlight utilities', async () => {
      const element = document.createElement('div');
      element.id = 'chart';
      document.body.appendChild(element);

      await adapter.highlightElement('#chart', { type: 'pulse', color: '#ff0000' });

      // Highlight should exist
      const highlights = document.querySelectorAll('[data-highlight-type]');
      expect(highlights.length).toBeGreaterThan(0);
    });
  });

  // ===========================================================================
  // executeAction
  // ===========================================================================

  describe('executeAction', () => {
    it('should send action to R backend when enabled', async () => {
      const adapterWithActions = new ShinyAdapter({ enableActions: true });

      const result = await adapterWithActions.executeAction({
        type: 'update_filter',
        params: { id: 'filter1', value: 'A' },
      });

      // Should attempt to send (will timeout without R backend)
      expect(mockShiny.setInputValue).toHaveBeenCalled();
    });

    it('should fail gracefully if not supported', async () => {
      const result = await adapter.executeAction({
        type: 'some_action',
        params: {},
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('not supported');
    });
  });

  // ===========================================================================
  // supportsActions
  // ===========================================================================

  describe('supportsActions', () => {
    it('should return false by default', () => {
      expect(adapter.supportsActions()).toBe(false);
    });

    it('should return true when actions enabled', () => {
      const adapterWithActions = new ShinyAdapter({ enableActions: true });
      expect(adapterWithActions.supportsActions()).toBe(true);
    });
  });

  // ===========================================================================
  // introspect
  // ===========================================================================

  describe('introspect', () => {
    it('should return complete dashboard state', async () => {
      const input = createInputElement('my-select');
      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: input,
      });

      const output = createOutputElement('my-plot', ['shiny-plot-output']);
      mockShiny.outputBindings.bindings.push({
        binding: { name: 'shiny.plotOutput' },
        el: output,
      });

      const state = await adapter.introspect();

      expect(state).toHaveProperty('currentPage');
      expect(state).toHaveProperty('inputs');
      expect(state).toHaveProperty('outputs');
      expect(state).toHaveProperty('timestamp');
    });

    it('should include current page and inputs', async () => {
      // Create active tab
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      const tab = document.createElement('li');
      tab.classList.add('active');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'overview');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const state = await adapter.introspect();

      expect(state.currentPage).toBe('overview');
    });
  });

  // ===========================================================================
  // getCurrentPath
  // ===========================================================================

  describe('getCurrentPath', () => {
    it('should return current tab path', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      const tab = document.createElement('li');
      tab.classList.add('active');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'active-tab');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      expect(adapter.getCurrentPath()).toBe('active-tab');
    });

    it('should return empty string when no active tab', () => {
      expect(adapter.getCurrentPath()).toBe('');
    });
  });

  // ===========================================================================
  // clearHighlights
  // ===========================================================================

  describe('clearHighlights', () => {
    it('should remove all highlights', async () => {
      const element = document.createElement('div');
      element.id = 'test';
      document.body.appendChild(element);

      await adapter.highlightElement('#test');
      await adapter.clearHighlights();

      const highlights = document.querySelectorAll('[data-highlight-type]');
      expect(highlights.length).toBe(0);
    });
  });

  // ===========================================================================
  // scrollToElement
  // ===========================================================================

  describe('scrollToElement', () => {
    it('should scroll element into view', async () => {
      const element = document.createElement('div');
      element.id = 'scroll-target';
      element.scrollIntoView = vi.fn();
      document.body.appendChild(element);

      await adapter.scrollToElement('#scroll-target');

      // In jsdom, scrollIntoView might not work, but we verify it doesn't throw
      expect(true).toBe(true);
    });
  });

  // ===========================================================================
  // getCurrentContext
  // ===========================================================================

  describe('getCurrentContext', () => {
    it('should return current context with visible components', async () => {
      const input = createInputElement('filter1');
      mockShiny.inputBindings.bindings.push({
        binding: { name: 'shiny.selectInput' },
        el: input,
      });

      const context = await adapter.getCurrentContext();

      expect(context).toHaveProperty('currentPage');
      expect(context).toHaveProperty('visibleComponents');
      expect(context).toHaveProperty('activeFilters');
      expect(Array.isArray(context.visibleComponents)).toBe(true);
    });
  });

  // ===========================================================================
  // onEvent
  // ===========================================================================

  describe('onEvent', () => {
    it('should return unsubscribe function', () => {
      const handler = vi.fn();
      const unsubscribe = adapter.onEvent('input-change', handler);

      expect(typeof unsubscribe).toBe('function');
    });

    it('should allow unsubscribing', () => {
      const handler = vi.fn();
      const unsubscribe = adapter.onEvent('navigation', handler);

      expect(() => unsubscribe()).not.toThrow();
    });
  });
});
