import { describe, it, expect } from 'vitest';
import {
  isGlossaryEntry,
  isManifestComponent,
  isManifestPage,
  isManifestNavigationNode,
  isManifestDataSource,
  isManifestAction,
  isComponentGroup,
  isDashboardManifest,
} from '../../src/manifest/types';

describe('Manifest Types', () => {
  describe('isGlossaryEntry', () => {
    it('should validate valid glossary entry', () => {
      const entry = {
        term: 'ARR',
        definition: 'Annual Recurring Revenue',
      };
      expect(isGlossaryEntry(entry)).toBe(true);
    });

    it('should reject entry without term', () => {
      const entry = {
        definition: 'Some definition',
      };
      expect(isGlossaryEntry(entry)).toBe(false);
    });

    it('should reject entry without definition', () => {
      const entry = {
        term: 'ARR',
      };
      expect(isGlossaryEntry(entry)).toBe(false);
    });

    it('should accept optional synonyms', () => {
      const entry = {
        term: 'ARR',
        definition: 'Annual Recurring Revenue',
        synonyms: ['annual revenue', 'yearly recurring'],
      };
      expect(isGlossaryEntry(entry)).toBe(true);
    });

    it('should accept optional relatedTerms', () => {
      const entry = {
        term: 'ARR',
        definition: 'Annual Recurring Revenue',
        relatedTerms: ['MRR', 'Revenue'],
      };
      expect(isGlossaryEntry(entry)).toBe(true);
    });

    it('should reject non-object values', () => {
      expect(isGlossaryEntry(null)).toBe(false);
      expect(isGlossaryEntry(undefined)).toBe(false);
      expect(isGlossaryEntry('string')).toBe(false);
      expect(isGlossaryEntry(123)).toBe(false);
    });

    it('should reject if term is not a string', () => {
      const entry = {
        term: 123,
        definition: 'Some definition',
      };
      expect(isGlossaryEntry(entry)).toBe(false);
    });

    it('should reject if synonyms is not an array', () => {
      const entry = {
        term: 'ARR',
        definition: 'Annual Recurring Revenue',
        synonyms: 'not an array',
      };
      expect(isGlossaryEntry(entry)).toBe(false);
    });
  });

  describe('isManifestComponent', () => {
    it('should validate component with id and label', () => {
      const component = {
        id: 'revenue_chart',
        label: 'Revenue Chart',
      };
      expect(isManifestComponent(component)).toBe(true);
    });

    it('should accept optional description', () => {
      const component = {
        id: 'revenue_chart',
        label: 'Revenue Chart',
        description: 'Shows monthly revenue trends',
      };
      expect(isManifestComponent(component)).toBe(true);
    });

    it('should accept optional type', () => {
      const component = {
        id: 'revenue_chart',
        label: 'Revenue Chart',
        type: 'chart',
      };
      expect(isManifestComponent(component)).toBe(true);
    });

    it('should accept optional dataBinding', () => {
      const component = {
        id: 'revenue_chart',
        label: 'Revenue Chart',
        dataBinding: {
          source: 'sales_data',
          fields: ['date', 'revenue'],
        },
      };
      expect(isManifestComponent(component)).toBe(true);
    });

    it('should reject component without id', () => {
      const component = {
        label: 'Revenue Chart',
      };
      expect(isManifestComponent(component)).toBe(false);
    });

    it('should reject component without label', () => {
      const component = {
        id: 'revenue_chart',
      };
      expect(isManifestComponent(component)).toBe(false);
    });

    it('should reject non-object values', () => {
      expect(isManifestComponent(null)).toBe(false);
      expect(isManifestComponent(undefined)).toBe(false);
    });
  });

  describe('isManifestPage', () => {
    it('should validate page with id and title', () => {
      const page = {
        id: 'overview',
        title: 'Overview',
      };
      expect(isManifestPage(page)).toBe(true);
    });

    it('should accept optional description', () => {
      const page = {
        id: 'overview',
        title: 'Overview',
        description: 'Main dashboard page',
      };
      expect(isManifestPage(page)).toBe(true);
    });

    it('should accept optional components array', () => {
      const page = {
        id: 'overview',
        title: 'Overview',
        components: [
          { id: 'chart1', label: 'Chart 1' },
          { id: 'chart2', label: 'Chart 2' },
        ],
      };
      expect(isManifestPage(page)).toBe(true);
    });

    it('should reject page without id', () => {
      const page = {
        title: 'Overview',
      };
      expect(isManifestPage(page)).toBe(false);
    });

    it('should reject page without title', () => {
      const page = {
        id: 'overview',
      };
      expect(isManifestPage(page)).toBe(false);
    });
  });

  describe('isManifestNavigationNode', () => {
    it('should validate node with id, label, and path', () => {
      const node = {
        id: 'overview',
        label: 'Overview',
        path: '/overview',
      };
      expect(isManifestNavigationNode(node)).toBe(true);
    });

    it('should accept optional description', () => {
      const node = {
        id: 'overview',
        label: 'Overview',
        path: '/overview',
        description: 'Main dashboard page',
      };
      expect(isManifestNavigationNode(node)).toBe(true);
    });

    it('should accept optional children', () => {
      const node = {
        id: 'reports',
        label: 'Reports',
        path: '/reports',
        children: [
          { id: 'sales', label: 'Sales', path: '/reports/sales' },
        ],
      };
      expect(isManifestNavigationNode(node)).toBe(true);
    });

    it('should reject node without path', () => {
      const node = {
        id: 'overview',
        label: 'Overview',
      };
      expect(isManifestNavigationNode(node)).toBe(false);
    });
  });

  describe('isManifestDataSource', () => {
    it('should validate data source with id and name', () => {
      const source = {
        id: 'sales_data',
        name: 'Sales Data',
      };
      expect(isManifestDataSource(source)).toBe(true);
    });

    it('should accept optional description', () => {
      const source = {
        id: 'sales_data',
        name: 'Sales Data',
        description: 'All sales transactions',
      };
      expect(isManifestDataSource(source)).toBe(true);
    });

    it('should accept optional fields', () => {
      const source = {
        id: 'sales_data',
        name: 'Sales Data',
        fields: [
          { name: 'date', type: 'date' },
          { name: 'amount', type: 'number' },
        ],
      };
      expect(isManifestDataSource(source)).toBe(true);
    });

    it('should reject data source without id', () => {
      const source = {
        name: 'Sales Data',
      };
      expect(isManifestDataSource(source)).toBe(false);
    });

    it('should reject data source without name', () => {
      const source = {
        id: 'sales_data',
      };
      expect(isManifestDataSource(source)).toBe(false);
    });
  });

  describe('isManifestAction', () => {
    it('should validate action with id, name, and description', () => {
      const action = {
        id: 'set_filter',
        name: 'Set Filter',
        description: 'Set a filter value',
      };
      expect(isManifestAction(action)).toBe(true);
    });

    it('should accept optional category', () => {
      const action = {
        id: 'set_filter',
        name: 'Set Filter',
        description: 'Set a filter value',
        category: 'update',
      };
      expect(isManifestAction(action)).toBe(true);
    });

    it('should accept optional parameters', () => {
      const action = {
        id: 'set_filter',
        name: 'Set Filter',
        description: 'Set a filter value',
        parameters: [
          { name: 'value', type: 'string', required: true },
        ],
      };
      expect(isManifestAction(action)).toBe(true);
    });

    it('should reject action without id', () => {
      const action = {
        name: 'Set Filter',
        description: 'Set a filter value',
      };
      expect(isManifestAction(action)).toBe(false);
    });

    it('should reject action without name', () => {
      const action = {
        id: 'set_filter',
        description: 'Set a filter value',
      };
      expect(isManifestAction(action)).toBe(false);
    });

    it('should reject action without description', () => {
      const action = {
        id: 'set_filter',
        name: 'Set Filter',
      };
      expect(isManifestAction(action)).toBe(false);
    });
  });

  describe('isComponentGroup', () => {
    it('should validate group with id, label, and componentIds', () => {
      const group = {
        id: 'filters',
        label: 'Filters',
        componentIds: ['date_filter', 'region_filter'],
      };
      expect(isComponentGroup(group)).toBe(true);
    });

    it('should accept optional description', () => {
      const group = {
        id: 'filters',
        label: 'Filters',
        componentIds: ['date_filter'],
        description: 'Global filter controls',
      };
      expect(isComponentGroup(group)).toBe(true);
    });

    it('should reject group without componentIds', () => {
      const group = {
        id: 'filters',
        label: 'Filters',
      };
      expect(isComponentGroup(group)).toBe(false);
    });

    it('should reject if componentIds is not an array', () => {
      const group = {
        id: 'filters',
        label: 'Filters',
        componentIds: 'not an array',
      };
      expect(isComponentGroup(group)).toBe(false);
    });
  });

  describe('isDashboardManifest', () => {
    it('should validate minimal manifest (name, version, description)', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      };
      expect(isDashboardManifest(manifest)).toBe(true);
    });

    it('should validate full manifest with all fields', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        author: 'Test Author',
        lastUpdated: '2024-01-01',
        capabilityLevel: 'level-2',
        aiInstructions: 'Some instructions',
        glossary: [{ term: 'ARR', definition: 'Annual Recurring Revenue' }],
        navigation: [{ id: 'main', label: 'Main', path: '/' }],
        pages: [{ id: 'home', title: 'Home' }],
        dataSources: [{ id: 'data', name: 'Data' }],
        actions: [{ id: 'action', name: 'Action', description: 'Do something' }],
        componentGroups: [{ id: 'group', label: 'Group', componentIds: ['a'] }],
      };
      expect(isDashboardManifest(manifest)).toBe(true);
    });

    it('should reject manifest without name', () => {
      const manifest = {
        version: '1.0.0',
        description: 'A test dashboard',
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });

    it('should reject manifest without version', () => {
      const manifest = {
        name: 'Test Dashboard',
        description: 'A test dashboard',
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });

    it('should reject manifest without description', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });

    it('should reject non-object values', () => {
      expect(isDashboardManifest(null)).toBe(false);
      expect(isDashboardManifest(undefined)).toBe(false);
      expect(isDashboardManifest('string')).toBe(false);
    });

    it('should reject if capabilityLevel is invalid', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        capabilityLevel: 'invalid-level',
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });

    it('should accept valid capabilityLevel values', () => {
      for (const level of ['level-0', 'level-1', 'level-2', 'level-3']) {
        const manifest = {
          name: 'Test',
          version: '1.0.0',
          description: 'Test',
          capabilityLevel: level,
        };
        expect(isDashboardManifest(manifest)).toBe(true);
      }
    });

    it('should reject if glossary contains invalid entries', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        glossary: [{ term: 'ARR' }], // missing definition
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });

    it('should reject if pages contains invalid entries', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        pages: [{ id: 'page' }], // missing title
      };
      expect(isDashboardManifest(manifest)).toBe(false);
    });
  });
});
