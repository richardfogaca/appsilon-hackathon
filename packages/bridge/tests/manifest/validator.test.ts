import { describe, it, expect } from 'vitest';
import { validateManifest } from '../../src/manifest/validator';

describe('validateManifest', () => {
  describe('required fields', () => {
    it('should pass for valid minimal manifest', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail if name is missing', () => {
      const manifest = {
        version: '1.0.0',
        description: 'A test dashboard',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'name')).toBe(true);
    });

    it('should fail if version is missing', () => {
      const manifest = {
        name: 'Test Dashboard',
        description: 'A test dashboard',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'version')).toBe(true);
    });

    it('should fail if description is missing', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'description')).toBe(true);
    });
  });

  describe('field types', () => {
    it('should fail if name is not a string', () => {
      const manifest = {
        name: 123,
        version: '1.0.0',
        description: 'A test dashboard',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'name' && e.code === 'INVALID_TYPE')).toBe(true);
    });

    it('should fail if glossary is not an array', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        glossary: 'not an array',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'glossary' && e.code === 'INVALID_TYPE')).toBe(
        true
      );
    });

    it('should validate capabilityLevel enum values', () => {
      const validLevels = ['level-0', 'level-1', 'level-2', 'level-3'];
      for (const level of validLevels) {
        const manifest = {
          name: 'Test',
          version: '1.0.0',
          description: 'Test',
          capabilityLevel: level,
        };
        const result = validateManifest(manifest);
        expect(result.valid).toBe(true);
      }
    });

    it('should fail for invalid capabilityLevel', () => {
      const manifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        capabilityLevel: 'invalid-level',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'capabilityLevel')).toBe(true);
    });
  });

  describe('nested validation', () => {
    it('should validate glossary entries', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        glossary: [{ term: 'ARR' }], // missing definition
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'glossary[0].definition')).toBe(true);
    });

    it('should validate page components', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        pages: [
          {
            id: 'page1',
            title: 'Page 1',
            components: [{ id: 'comp1' }], // missing label
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'pages[0].components[0].label')).toBe(true);
    });

    it('should validate action parameters', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        actions: [
          {
            id: 'action1',
            name: 'Action 1',
            // missing description
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'actions[0].description')).toBe(true);
    });

    it('should validate navigation nodes', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        navigation: [
          {
            id: 'nav1',
            label: 'Nav 1',
            // missing path
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'navigation[0].path')).toBe(true);
    });

    it('should validate data sources', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        dataSources: [
          {
            id: 'source1',
            // missing name
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'dataSources[0].name')).toBe(true);
    });

    it('should validate component groups', () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
        componentGroups: [
          {
            id: 'group1',
            label: 'Group 1',
            // missing componentIds
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.field === 'componentGroups[0].componentIds')).toBe(true);
    });
  });

  describe('error messages', () => {
    it('should provide field path in error', () => {
      const manifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        pages: [
          {
            id: 'page1',
            title: 'Page 1',
            components: [{ id: 'comp1' }],
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      const error = result.errors.find((e) => e.field.includes('components'));
      expect(error).toBeDefined();
      expect(error?.field).toBe('pages[0].components[0].label');
    });

    it('should provide helpful message for type errors', () => {
      const manifest = {
        name: 123,
        version: '1.0.0',
        description: 'Test',
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      const error = result.errors.find((e) => e.field === 'name');
      expect(error?.message).toContain('string');
    });

    it('should collect all errors, not stop at first', () => {
      const manifest = {
        // missing name, version, description
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(3);
      expect(result.errors.some((e) => e.field === 'name')).toBe(true);
      expect(result.errors.some((e) => e.field === 'version')).toBe(true);
      expect(result.errors.some((e) => e.field === 'description')).toBe(true);
    });

    it('should include error code', () => {
      const manifest = {
        version: '1.0.0',
        description: 'Test',
      };
      const result = validateManifest(manifest);
      const error = result.errors.find((e) => e.field === 'name');
      expect(error?.code).toBe('REQUIRED');
    });
  });

  describe('valid manifests', () => {
    it('should validate full manifest with all fields', () => {
      const manifest = {
        name: 'Sales Dashboard',
        version: '2.0.0',
        description: 'Enterprise sales analytics',
        author: 'Analytics Team',
        lastUpdated: '2024-01-15',
        capabilityLevel: 'level-2',
        aiInstructions: 'Focus on revenue metrics',
        glossary: [
          { term: 'ARR', definition: 'Annual Recurring Revenue', synonyms: ['annual revenue'] },
          { term: 'MRR', definition: 'Monthly Recurring Revenue', relatedTerms: ['ARR'] },
        ],
        navigation: [
          { id: 'overview', label: 'Overview', path: '/overview', description: 'Main page' },
          {
            id: 'reports',
            label: 'Reports',
            path: '/reports',
            children: [{ id: 'sales', label: 'Sales', path: '/reports/sales' }],
          },
        ],
        pages: [
          {
            id: 'overview',
            title: 'Overview',
            description: 'Main dashboard page',
            components: [
              {
                id: 'revenue_chart',
                label: 'Revenue Chart',
                description: 'Monthly revenue trend',
                type: 'chart',
                dataBinding: { source: 'sales', fields: ['date', 'revenue'] },
              },
            ],
          },
        ],
        dataSources: [
          {
            id: 'sales',
            name: 'Sales Data',
            description: 'All sales transactions',
            fields: [
              { name: 'date', type: 'date', filterable: true },
              { name: 'revenue', type: 'number', aggregatable: true },
            ],
          },
        ],
        actions: [
          {
            id: 'set_filter',
            name: 'Set Filter',
            description: 'Apply a filter',
            category: 'update',
            parameters: [{ name: 'value', type: 'string', required: true }],
          },
        ],
        componentGroups: [
          {
            id: 'filters',
            label: 'Filters',
            description: 'Global filters',
            componentIds: ['date_filter', 'region_filter'],
          },
        ],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('edge cases', () => {
    it('should handle null input', () => {
      const result = validateManifest(null);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.code === 'INVALID_TYPE')).toBe(true);
    });

    it('should handle undefined input', () => {
      const result = validateManifest(undefined);
      expect(result.valid).toBe(false);
    });

    it('should handle non-object input', () => {
      const result = validateManifest('string');
      expect(result.valid).toBe(false);
    });

    it('should handle empty arrays', () => {
      const manifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        glossary: [],
        pages: [],
        actions: [],
      };
      const result = validateManifest(manifest);
      expect(result.valid).toBe(true);
    });
  });
});
