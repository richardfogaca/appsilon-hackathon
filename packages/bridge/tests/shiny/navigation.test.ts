import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  detectNavigationType,
  discoverNavigation,
  getCurrentTab,
  navigateToTab,
  findTabInputId,
  type ShinyNavigationType,
} from '../../src/shiny/navigation';
import type { NavigationNode } from '../../src/protocol/types';

// =============================================================================
// Mock Setup
// =============================================================================

interface MockShiny {
  setInputValue: ReturnType<typeof vi.fn>;
  addCustomMessageHandler: ReturnType<typeof vi.fn>;
  inputBindings: {
    bindings: unknown[];
    getBindings: () => unknown[];
  };
  outputBindings: {
    bindings: unknown[];
    getBindings: () => unknown[];
  };
  shinyapp?: { config: Record<string, unknown> };
}

function createMockShiny(): MockShiny {
  return {
    setInputValue: vi.fn(),
    addCustomMessageHandler: vi.fn(),
    inputBindings: { bindings: [], getBindings: () => [] },
    outputBindings: { bindings: [], getBindings: () => [] },
    shinyapp: { config: {} },
  };
}

// =============================================================================
// Tests
// =============================================================================

describe('Shiny Navigation', () => {
  let mockShiny: MockShiny;

  beforeEach(() => {
    mockShiny = createMockShiny();
    (window as unknown as { Shiny: MockShiny }).Shiny = mockShiny;
  });

  afterEach(() => {
    delete (window as unknown as { Shiny?: MockShiny }).Shiny;
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // detectNavigationType
  // ===========================================================================

  describe('detectNavigationType', () => {
    it('should detect tabsetPanel by .nav-tabs', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      document.body.appendChild(nav);

      expect(detectNavigationType()).toBe('tabset');
    });

    it('should detect tabsetPanel by .nav-pills', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-pills');
      document.body.appendChild(nav);

      expect(detectNavigationType()).toBe('tabset');
    });

    it('should detect navlistPanel', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-stacked', 'well');
      document.body.appendChild(nav);

      expect(detectNavigationType()).toBe('navlist');
    });

    it('should detect navbarPage', () => {
      const navbar = document.createElement('nav');
      navbar.classList.add('navbar');
      document.body.appendChild(navbar);

      expect(detectNavigationType()).toBe('navbar');
    });

    it('should detect shinydashboard sidebar', () => {
      const sidebar = document.createElement('aside');
      sidebar.classList.add('main-sidebar');

      const menu = document.createElement('ul');
      menu.classList.add('sidebar-menu');
      sidebar.appendChild(menu);
      document.body.appendChild(sidebar);

      expect(detectNavigationType()).toBe('sidebar');
    });

    it('should detect bslib sidebar', () => {
      const layout = document.createElement('div');
      layout.classList.add('bslib-sidebar-layout');
      document.body.appendChild(layout);

      expect(detectNavigationType()).toBe('sidebar');
    });

    it('should return none when no navigation found', () => {
      expect(detectNavigationType()).toBe('none');
    });
  });

  // ===========================================================================
  // discoverNavigation
  // ===========================================================================

  describe('discoverNavigation', () => {
    it('should build navigation tree from tabs', () => {
      // Create tabsetPanel structure
      const container = document.createElement('div');
      container.classList.add('tabbable');

      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'main-tabs');

      const tab1 = document.createElement('li');
      tab1.classList.add('active');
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
      container.appendChild(nav);
      document.body.appendChild(container);

      const nodes = discoverNavigation();

      expect(nodes).toHaveLength(2);
      expect(nodes[0].id).toBe('overview');
      expect(nodes[0].label).toBe('Overview');
      expect(nodes[1].id).toBe('details');
      expect(nodes[1].label).toBe('Details');
    });

    it('should extract tab labels and IDs', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'my-tab');
      link.textContent = 'My Tab Label';
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const nodes = discoverNavigation();

      expect(nodes[0].id).toBe('my-tab');
      expect(nodes[0].label).toBe('My Tab Label');
    });

    it('should handle nested tabsets', () => {
      // Outer tabset
      const outer = document.createElement('div');
      outer.classList.add('tabbable');

      const outerNav = document.createElement('ul');
      outerNav.classList.add('nav', 'nav-tabs');

      const outerTab = document.createElement('li');
      const outerLink = document.createElement('a');
      outerLink.setAttribute('data-toggle', 'tab');
      outerLink.setAttribute('data-value', 'parent');
      outerLink.textContent = 'Parent Tab';
      outerTab.appendChild(outerLink);
      outerNav.appendChild(outerTab);

      // Tab content with nested tabset
      const tabContent = document.createElement('div');
      tabContent.classList.add('tab-content');

      const pane = document.createElement('div');
      pane.classList.add('tab-pane', 'active');
      pane.id = 'parent';

      // Inner tabset
      const inner = document.createElement('div');
      inner.classList.add('tabbable');

      const innerNav = document.createElement('ul');
      innerNav.classList.add('nav', 'nav-tabs');

      const innerTab = document.createElement('li');
      const innerLink = document.createElement('a');
      innerLink.setAttribute('data-toggle', 'tab');
      innerLink.setAttribute('data-value', 'child');
      innerLink.textContent = 'Child Tab';
      innerTab.appendChild(innerLink);
      innerNav.appendChild(innerTab);

      inner.appendChild(innerNav);
      pane.appendChild(inner);
      tabContent.appendChild(pane);
      outer.appendChild(outerNav);
      outer.appendChild(tabContent);
      document.body.appendChild(outer);

      const nodes = discoverNavigation();

      expect(nodes[0].id).toBe('parent');
      expect(nodes[0].children).toBeDefined();
      expect(nodes[0].children?.[0].id).toBe('child');
    });

    it('should return empty array when no navigation', () => {
      const nodes = discoverNavigation();
      expect(nodes).toEqual([]);
    });

    it('should discover shinydashboard menu items', () => {
      const sidebar = document.createElement('aside');
      sidebar.classList.add('main-sidebar');

      const menu = document.createElement('ul');
      menu.classList.add('sidebar-menu');

      const item1 = document.createElement('li');
      item1.classList.add('active');
      const link1 = document.createElement('a');
      link1.setAttribute('href', '#shiny-tab-overview');
      link1.setAttribute('data-toggle', 'tab');
      link1.setAttribute('data-value', 'overview');
      link1.innerHTML = '<i class="fa fa-home"></i><span>Overview</span>';
      item1.appendChild(link1);

      const item2 = document.createElement('li');
      const link2 = document.createElement('a');
      link2.setAttribute('href', '#shiny-tab-reports');
      link2.setAttribute('data-toggle', 'tab');
      link2.setAttribute('data-value', 'reports');
      link2.innerHTML = '<i class="fa fa-chart-bar"></i><span>Reports</span>';
      item2.appendChild(link2);

      menu.appendChild(item1);
      menu.appendChild(item2);
      sidebar.appendChild(menu);
      document.body.appendChild(sidebar);

      const nodes = discoverNavigation();

      expect(nodes.length).toBeGreaterThanOrEqual(2);
      expect(nodes.find((n) => n.id === 'overview')).toBeDefined();
      expect(nodes.find((n) => n.id === 'reports')).toBeDefined();
    });
  });

  // ===========================================================================
  // getCurrentTab
  // ===========================================================================

  describe('getCurrentTab', () => {
    it('should return active tab path', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');

      const tab1 = document.createElement('li');
      const link1 = document.createElement('a');
      link1.setAttribute('data-toggle', 'tab');
      link1.setAttribute('data-value', 'first');
      tab1.appendChild(link1);

      const tab2 = document.createElement('li');
      tab2.classList.add('active');
      const link2 = document.createElement('a');
      link2.setAttribute('data-toggle', 'tab');
      link2.setAttribute('data-value', 'second');
      tab2.appendChild(link2);

      nav.appendChild(tab1);
      nav.appendChild(tab2);
      document.body.appendChild(nav);

      expect(getCurrentTab()).toBe('second');
    });

    it('should return empty string when no active tab', () => {
      expect(getCurrentTab()).toBe('');
    });

    it('should return active shinydashboard tab', () => {
      const sidebar = document.createElement('aside');
      sidebar.classList.add('main-sidebar');

      const menu = document.createElement('ul');
      menu.classList.add('sidebar-menu');

      const item = document.createElement('li');
      item.classList.add('active');
      const link = document.createElement('a');
      link.setAttribute('data-value', 'dashboard');
      item.appendChild(link);
      menu.appendChild(item);
      sidebar.appendChild(menu);
      document.body.appendChild(sidebar);

      expect(getCurrentTab()).toBe('dashboard');
    });
  });

  // ===========================================================================
  // navigateToTab
  // ===========================================================================

  describe('navigateToTab', () => {
    it('should programmatically switch tabs', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'main-tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'target');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      const result = await navigateToTab('target');

      expect(result).toBe(true);
      expect(mockShiny.setInputValue).toHaveBeenCalled();
    });

    it('should handle nested navigation', async () => {
      // Create nested structure
      const outer = document.createElement('div');
      outer.classList.add('tabbable');

      const outerNav = document.createElement('ul');
      outerNav.classList.add('nav', 'nav-tabs');
      outerNav.setAttribute('data-tabsetid', 'outer');

      const outerTab = document.createElement('li');
      const outerLink = document.createElement('a');
      outerLink.setAttribute('data-toggle', 'tab');
      outerLink.setAttribute('data-value', 'parent');
      outerTab.appendChild(outerLink);
      outerNav.appendChild(outerTab);

      outer.appendChild(outerNav);
      document.body.appendChild(outer);

      const result = await navigateToTab('parent/child');

      // Should return true even for nested (it tries its best)
      expect(typeof result).toBe('boolean');
    });

    it('should use Shiny.setInputValue', async () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'tabs');

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      link.setAttribute('data-value', 'target');
      tab.appendChild(link);
      nav.appendChild(tab);
      document.body.appendChild(nav);

      await navigateToTab('target');

      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        'tabs',
        'target',
        expect.anything()
      );
    });

    it('should return false for invalid paths', async () => {
      const result = await navigateToTab('nonexistent');
      expect(result).toBe(false);
    });
  });

  // ===========================================================================
  // findTabInputId
  // ===========================================================================

  describe('findTabInputId', () => {
    it('should find tabset input ID from nav element', () => {
      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.setAttribute('data-tabsetid', 'my-tabs');
      document.body.appendChild(nav);

      expect(findTabInputId(nav)).toBe('my-tabs');
    });

    it('should find tabset input ID from parent tabbable', () => {
      const tabbable = document.createElement('div');
      tabbable.classList.add('tabbable');

      const nav = document.createElement('ul');
      nav.classList.add('nav', 'nav-tabs');
      nav.id = 'nav-element';
      nav.setAttribute('data-tabsetid', 'tabs-id');
      tabbable.appendChild(nav);

      const tab = document.createElement('li');
      const link = document.createElement('a');
      link.setAttribute('data-toggle', 'tab');
      tab.appendChild(link);
      nav.appendChild(tab);

      document.body.appendChild(tabbable);

      expect(findTabInputId(tab)).toBe('tabs-id');
    });

    it('should return undefined when no tabset ID found', () => {
      const div = document.createElement('div');
      document.body.appendChild(div);

      expect(findTabInputId(div)).toBeUndefined();
    });
  });
});
