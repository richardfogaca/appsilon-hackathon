import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadManifest } from '../../src/manifest/loader';

describe('loadManifest', () => {
  describe('JSON loading', () => {
    it('should load valid JSON string', async () => {
      const jsonString = JSON.stringify({
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      });

      const result = await loadManifest(jsonString);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.name).toBe('Test Dashboard');
        expect(result.manifest.version).toBe('1.0.0');
      }
    });

    it('should load JSON object directly', async () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      };

      const result = await loadManifest(manifest);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.name).toBe('Test Dashboard');
      }
    });

    it('should fail on invalid JSON syntax', async () => {
      // This looks like JSON but has a trailing comma that makes it invalid
      const invalidJson = '{ "name": "test", "value": [1,2,] }';

      const result = await loadManifest(invalidJson);

      expect(result.success).toBe(false);
      if (!result.success) {
        // Either parse error or validation error is acceptable
        expect(result.error).toBeDefined();
      }
    });
  });

  describe('YAML loading', () => {
    it('should load valid YAML string', async () => {
      const yamlString = `
name: Test Dashboard
version: "1.0.0"
description: A test dashboard
`;

      const result = await loadManifest(yamlString);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.name).toBe('Test Dashboard');
        expect(result.manifest.version).toBe('1.0.0');
      }
    });

    it('should handle multi-line aiInstructions', async () => {
      const yamlString = `
name: Test Dashboard
version: "1.0.0"
description: A test dashboard
aiInstructions: |
  This is line 1.
  This is line 2.
  This is line 3.
`;

      const result = await loadManifest(yamlString);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.aiInstructions).toContain('line 1');
        expect(result.manifest.aiInstructions).toContain('line 2');
        expect(result.manifest.aiInstructions).toContain('line 3');
      }
    });

    it('should fail on invalid YAML syntax', async () => {
      const invalidYaml = `
name: Test
  version: bad indentation
`;

      const result = await loadManifest(invalidYaml);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });

    it('should parse YAML arrays', async () => {
      const yamlString = `
name: Test Dashboard
version: "1.0.0"
description: A test dashboard
glossary:
  - term: ARR
    definition: Annual Recurring Revenue
  - term: MRR
    definition: Monthly Recurring Revenue
`;

      const result = await loadManifest(yamlString);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.glossary).toHaveLength(2);
        expect(result.manifest.glossary?.[0].term).toBe('ARR');
      }
    });
  });

  describe('URL loading', () => {
    beforeEach(() => {
      vi.stubGlobal('fetch', vi.fn());
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('should fetch and parse YAML from URL', async () => {
      const yamlContent = `
name: Remote Dashboard
version: "2.0.0"
description: Fetched from URL
`;

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(yamlContent),
      } as Response);

      const result = await loadManifest(new URL('https://example.com/manifest.yaml'));

      expect(fetch).toHaveBeenCalledWith(new URL('https://example.com/manifest.yaml'));
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.name).toBe('Remote Dashboard');
      }
    });

    it('should fetch and parse JSON from URL', async () => {
      const jsonContent = JSON.stringify({
        name: 'Remote Dashboard',
        version: '2.0.0',
        description: 'Fetched from URL',
      });

      vi.mocked(fetch).mockResolvedValueOnce({
        ok: true,
        text: () => Promise.resolve(jsonContent),
      } as Response);

      const result = await loadManifest(new URL('https://example.com/manifest.json'));

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.manifest.name).toBe('Remote Dashboard');
      }
    });

    it('should handle fetch errors gracefully', async () => {
      vi.mocked(fetch).mockRejectedValueOnce(new Error('Network error'));

      const result = await loadManifest(new URL('https://example.com/manifest.yaml'));

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('fetch');
      }
    });

    it('should handle non-ok response', async () => {
      vi.mocked(fetch).mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      } as Response);

      const result = await loadManifest(new URL('https://example.com/manifest.yaml'));

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('404');
      }
    });
  });

  describe('validation integration', () => {
    it('should validate after parsing', async () => {
      const manifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      };

      const result = await loadManifest(manifest);

      expect(result.success).toBe(true);
    });

    it('should return validation errors', async () => {
      const manifest = {
        // missing required fields
        name: 'Test',
      };

      const result = await loadManifest(manifest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.validationErrors).toBeDefined();
        expect(result.validationErrors?.length).toBeGreaterThan(0);
      }
    });

    it('should validate nested structures', async () => {
      const manifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
        glossary: [{ term: 'ARR' }], // missing definition
      };

      const result = await loadManifest(manifest);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.validationErrors?.some((e) => e.field.includes('glossary'))).toBe(true);
      }
    });
  });

  describe('options', () => {
    it('should skip validation when skipValidation is true', async () => {
      const manifest = {
        name: 'Test',
        // missing version and description
      };

      const result = await loadManifest(manifest, { skipValidation: true });

      expect(result.success).toBe(true);
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', async () => {
      const result = await loadManifest('');

      expect(result.success).toBe(false);
    });

    it('should handle whitespace-only string', async () => {
      const result = await loadManifest('   \n\n   ');

      expect(result.success).toBe(false);
    });

    it('should handle null values in YAML', async () => {
      const yamlString = `
name: Test Dashboard
version: "1.0.0"
description: A test dashboard
author: null
`;

      const result = await loadManifest(yamlString);

      expect(result.success).toBe(true);
    });
  });
});
