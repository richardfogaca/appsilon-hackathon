import { describe, it, expect } from 'vitest';
import {
  mergeWithManifest,
  mergeComponent,
  mergeNavigation,
} from '../../src/manifest/merger';
import type { ComponentDescriptor, NavigationNode } from '../../src/protocol/types';
import type { DashboardManifest } from '../../src/manifest/types';

describe('mergeWithManifest', () => {
  const baseManifest: DashboardManifest = {
    name: 'Test Dashboard',
    version: '1.0.0',
    description: 'A test dashboard',
    pages: [
      {
        id: 'overview',
        title: 'Overview',
        components: [
          {
            id: 'revenue_chart',
            label: 'Revenue Chart',
            description: 'Monthly revenue trend visualization',
            dataBinding: { source: 'sales', fields: ['date', 'revenue'] },
          },
          {
            id: 'sales_table',
            label: 'Sales Table',
            description: 'Detailed sales data',
          },
        ],
      },
    ],
  };

  describe('component enrichment', () => {
    it('should add label from manifest to discovered component', () => {
      const discovered: ComponentDescriptor[] = [
        {
          id: 'revenue_chart',
          type: 'chart',
          selector: '#revenue-chart',
        },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged[0].label).toBe('Revenue Chart');
    });

    it('should add description from manifest', () => {
      const discovered: ComponentDescriptor[] = [
        {
          id: 'revenue_chart',
          type: 'chart',
          selector: '#revenue-chart',
        },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged[0].description).toBe('Monthly revenue trend visualization');
    });

    it('should add dataBinding from manifest', () => {
      const discovered: ComponentDescriptor[] = [
        {
          id: 'revenue_chart',
          type: 'chart',
          selector: '#revenue-chart',
        },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged[0].dataBinding).toEqual({
        source: 'sales',
        fields: ['date', 'revenue'],
      });
    });

    it('should preserve discovered properties not in manifest', () => {
      const discovered: ComponentDescriptor[] = [
        {
          id: 'revenue_chart',
          type: 'chart',
          subtype: 'bar-chart',
          selector: '#revenue-chart',
          metadata: { customKey: 'customValue' },
        },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged[0].type).toBe('chart');
      expect(merged[0].subtype).toBe('bar-chart');
      expect(merged[0].selector).toBe('#revenue-chart');
      expect(merged[0].metadata).toEqual({ customKey: 'customValue' });
    });

    it('should prefer manifest label over discovered label', () => {
      const discovered: ComponentDescriptor[] = [
        {
          id: 'revenue_chart',
          type: 'chart',
          selector: '#revenue-chart',
          label: 'Auto-detected Label',
        },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // Manifest label should take precedence
      expect(merged[0].label).toBe('Revenue Chart');
    });
  });

  describe('matching', () => {
    it('should match components by id', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'revenue_chart', type: 'chart', selector: '#rc' },
        { id: 'sales_table', type: 'table', selector: '#st' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged.find((c) => c.id === 'revenue_chart')?.label).toBe('Revenue Chart');
      expect(merged.find((c) => c.id === 'sales_table')?.label).toBe('Sales Table');
    });

    it('should not modify components not in manifest', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'unknown_component', type: 'unknown', selector: '#uc' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged[0].id).toBe('unknown_component');
      expect(merged[0].label).toBeUndefined();
      expect(merged[0].description).toBeUndefined();
    });

    it('should handle manifest without pages', () => {
      const manifest: DashboardManifest = {
        name: 'Minimal',
        version: '1.0.0',
        description: 'Minimal manifest',
      };

      const discovered: ComponentDescriptor[] = [
        { id: 'some_comp', type: 'chart', selector: '#sc' },
      ];

      const merged = mergeWithManifest(discovered, manifest);

      expect(merged).toHaveLength(1);
      expect(merged[0].id).toBe('some_comp');
    });
  });

  describe('unmatched manifest components', () => {
    it('should NOT include manifest components that were not discovered', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'revenue_chart', type: 'chart', selector: '#rc' },
        // sales_table is only in manifest but not discovered
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // Unmatched manifest components should NOT be added (they have no selector)
      const salesTable = merged.find((c) => c.id === 'sales_table');
      expect(salesTable).toBeUndefined();
    });

    it('should only return discovered components', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'revenue_chart', type: 'chart', selector: '#rc' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // Only the discovered component should be in the result
      expect(merged).toHaveLength(1);
      expect(merged[0].id).toBe('revenue_chart');
    });
  });

  describe('namespace-aware matching (Shiny modules)', () => {
    it('should match namespaced discovered ID to non-namespaced manifest ID', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'overview-revenue_chart', type: 'chart', selector: '#overview-revenue_chart' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // Should match "overview-revenue_chart" to manifest's "revenue_chart"
      expect(merged[0].label).toBe('Revenue Chart');
      expect(merged[0].description).toBe('Monthly revenue trend visualization');
    });

    it('should preserve original discovered ID and selector after namespace match', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'overview-revenue_chart', type: 'chart', selector: '#overview-revenue_chart' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // ID and selector should remain namespaced
      expect(merged[0].id).toBe('overview-revenue_chart');
      expect(merged[0].selector).toBe('#overview-revenue_chart');
    });

    it('should prefer exact match over namespace suffix match', () => {
      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        pages: [{
          id: 'page1',
          title: 'Page 1',
          components: [
            { id: 'revenue_chart', label: 'Suffix Match' },
            { id: 'overview-revenue_chart', label: 'Exact Match' },
          ],
        }],
      };

      const discovered: ComponentDescriptor[] = [
        { id: 'overview-revenue_chart', type: 'chart', selector: '#orc' },
      ];

      const merged = mergeWithManifest(discovered, manifest);

      // Exact match should win
      expect(merged[0].label).toBe('Exact Match');
    });

    it('should match multiple namespaced components', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'overview-revenue_chart', type: 'chart', selector: '#orc' },
        { id: 'overview-sales_table', type: 'table', selector: '#ost' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      expect(merged.find((c) => c.id === 'overview-revenue_chart')?.label).toBe('Revenue Chart');
      expect(merged.find((c) => c.id === 'overview-sales_table')?.label).toBe('Sales Table');
    });

    it('should handle nested namespace prefixes', () => {
      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        pages: [{
          id: 'page1',
          title: 'Page 1',
          components: [
            { id: 'nested_chart', label: 'Nested Chart' },
          ],
        }],
      };

      const discovered: ComponentDescriptor[] = [
        // Shiny can have deeply nested modules: "parent-child-nested_chart"
        // Our simple matching only strips the first prefix
        { id: 'parent-child-nested_chart', type: 'chart', selector: '#pcnc' },
      ];

      const merged = mergeWithManifest(discovered, manifest);

      // Should match "parent-child-nested_chart" → "child-nested_chart" (doesn't match)
      // This is a limitation - only strips first namespace segment
      // In this case, it won't match unless manifest has "child-nested_chart"
      expect(merged[0].label).toBeUndefined();
    });

    it('should not match if suffix does not exist in manifest', () => {
      const discovered: ComponentDescriptor[] = [
        { id: 'overview-unknown_component', type: 'chart', selector: '#ouc' },
      ];

      const merged = mergeWithManifest(discovered, baseManifest);

      // No match, so no enrichment
      expect(merged[0].label).toBeUndefined();
      expect(merged[0].description).toBeUndefined();
    });
  });

  describe('multiple pages', () => {
    it('should merge components from all pages', () => {
      const manifest: DashboardManifest = {
        name: 'Multi-page',
        version: '1.0.0',
        description: 'Dashboard with multiple pages',
        pages: [
          {
            id: 'page1',
            title: 'Page 1',
            components: [{ id: 'comp1', label: 'Component 1' }],
          },
          {
            id: 'page2',
            title: 'Page 2',
            components: [{ id: 'comp2', label: 'Component 2' }],
          },
        ],
      };

      const discovered: ComponentDescriptor[] = [
        { id: 'comp1', type: 'chart', selector: '#c1' },
        { id: 'comp2', type: 'table', selector: '#c2' },
      ];

      const merged = mergeWithManifest(discovered, manifest);

      expect(merged.find((c) => c.id === 'comp1')?.label).toBe('Component 1');
      expect(merged.find((c) => c.id === 'comp2')?.label).toBe('Component 2');
    });
  });
});

describe('mergeComponent', () => {
  it('should merge discovered component with manifest data', () => {
    const discovered: ComponentDescriptor = {
      id: 'chart1',
      type: 'chart',
      selector: '#chart1',
    };

    const manifestComponent = {
      id: 'chart1',
      label: 'Revenue Chart',
      description: 'Shows revenue',
      dataBinding: { source: 'sales', fields: ['revenue'] },
    };

    const merged = mergeComponent(discovered, manifestComponent);

    expect(merged.id).toBe('chart1');
    expect(merged.type).toBe('chart');
    expect(merged.selector).toBe('#chart1');
    expect(merged.label).toBe('Revenue Chart');
    expect(merged.description).toBe('Shows revenue');
    expect(merged.dataBinding).toEqual({ source: 'sales', fields: ['revenue'] });
  });

  it('should not overwrite with undefined manifest values', () => {
    const discovered: ComponentDescriptor = {
      id: 'chart1',
      type: 'chart',
      selector: '#chart1',
      description: 'Auto-detected description',
    };

    const manifestComponent = {
      id: 'chart1',
      label: 'Revenue Chart',
      // no description or dataBinding
    };

    const merged = mergeComponent(discovered, manifestComponent);

    // Manifest label should be applied
    expect(merged.label).toBe('Revenue Chart');
    // Original description should remain since manifest doesn't have one
    expect(merged.description).toBe('Auto-detected description');
  });
});

describe('mergeNavigation', () => {
  it('should merge navigation with descriptions from manifest', () => {
    const discovered: NavigationNode[] = [
      {
        id: 'overview',
        label: 'Overview',
        path: '/overview',
        type: 'page',
      },
    ];

    const manifest: DashboardManifest = {
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      navigation: [
        {
          id: 'overview',
          label: 'Dashboard Overview',
          path: '/overview',
          description: 'Main dashboard page with key metrics',
        },
      ],
    };

    const merged = mergeNavigation(discovered, manifest);

    expect(merged[0].description).toBe('Main dashboard page with key metrics');
    // Prefer manifest label
    expect(merged[0].label).toBe('Dashboard Overview');
  });

  it('should preserve discovered navigation properties', () => {
    const discovered: NavigationNode[] = [
      {
        id: 'overview',
        label: 'Overview',
        path: '/overview',
        type: 'page',
        icon: 'home',
      },
    ];

    const manifest: DashboardManifest = {
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      navigation: [
        {
          id: 'overview',
          label: 'Overview',
          path: '/overview',
          description: 'Main page',
        },
      ],
    };

    const merged = mergeNavigation(discovered, manifest);

    expect(merged[0].type).toBe('page');
    expect(merged[0].icon).toBe('home');
  });

  it('should handle nested navigation', () => {
    const discovered: NavigationNode[] = [
      {
        id: 'reports',
        label: 'Reports',
        path: '/reports',
        type: 'page',
        children: [
          {
            id: 'sales-report',
            label: 'Sales',
            path: '/reports/sales',
            type: 'tab',
          },
        ],
      },
    ];

    const manifest: DashboardManifest = {
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      navigation: [
        {
          id: 'reports',
          label: 'Reports',
          path: '/reports',
          description: 'All reports',
          children: [
            {
              id: 'sales-report',
              label: 'Sales Report',
              path: '/reports/sales',
              description: 'Detailed sales analysis',
            },
          ],
        },
      ],
    };

    const merged = mergeNavigation(discovered, manifest);

    expect(merged[0].description).toBe('All reports');
    expect(merged[0].children?.[0].label).toBe('Sales Report');
    expect(merged[0].children?.[0].description).toBe('Detailed sales analysis');
  });

  it('should not modify navigation not in manifest', () => {
    const discovered: NavigationNode[] = [
      {
        id: 'unknown',
        label: 'Unknown Page',
        path: '/unknown',
        type: 'page',
      },
    ];

    const manifest: DashboardManifest = {
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
    };

    const merged = mergeNavigation(discovered, manifest);

    expect(merged[0].label).toBe('Unknown Page');
    expect(merged[0].description).toBeUndefined();
  });

  it('should add manifest-only navigation nodes', () => {
    const discovered: NavigationNode[] = [
      {
        id: 'page1',
        label: 'Page 1',
        path: '/page1',
        type: 'page',
      },
    ];

    const manifest: DashboardManifest = {
      name: 'Test',
      version: '1.0.0',
      description: 'Test',
      navigation: [
        {
          id: 'page1',
          label: 'Page 1',
          path: '/page1',
        },
        {
          id: 'page2',
          label: 'Page 2',
          path: '/page2',
          description: 'Second page',
        },
      ],
    };

    const merged = mergeNavigation(discovered, manifest);

    expect(merged).toHaveLength(2);
    const page2 = merged.find((n) => n.id === 'page2');
    expect(page2).toBeDefined();
    expect(page2?.description).toBe('Second page');
  });
});
