import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { detectPlatform, createAdapter, type Platform } from '../../src/adapters/factory';
import { ShinyAdapter } from '../../src/adapters/shiny';
import type { DashboardManifest } from '../../src/manifest/types';

// =============================================================================
// Mock Setup
// =============================================================================

interface MockShiny {
  setInputValue: ReturnType<typeof vi.fn>;
  addCustomMessageHandler: ReturnType<typeof vi.fn>;
  inputBindings: { bindings: unknown[]; getBindings: () => unknown[] };
  outputBindings: { bindings: unknown[]; getBindings: () => unknown[] };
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

describe('Adapter Factory', () => {
  afterEach(() => {
    delete (window as unknown as { Shiny?: MockShiny }).Shiny;
    document.body.innerHTML = '';
  });

  // ===========================================================================
  // detectPlatform
  // ===========================================================================

  describe('detectPlatform', () => {
    it('should detect Shiny when window.Shiny exists', () => {
      (window as unknown as { Shiny: MockShiny }).Shiny = createMockShiny();
      expect(detectPlatform()).toBe('shiny');
    });

    it('should return unknown when Shiny not present', () => {
      expect(detectPlatform()).toBe('unknown');
    });

    it('should detect Shiny by shiny-bound classes', () => {
      const input = document.createElement('div');
      input.classList.add('shiny-bound-input');
      document.body.appendChild(input);

      expect(detectPlatform()).toBe('shiny');
    });

    it('should detect Shiny by shiny-output classes', () => {
      const output = document.createElement('div');
      output.classList.add('shiny-plot-output');
      document.body.appendChild(output);

      expect(detectPlatform()).toBe('shiny');
    });
  });

  // ===========================================================================
  // createAdapter
  // ===========================================================================

  describe('createAdapter', () => {
    it('should create ShinyAdapter for Shiny apps', () => {
      (window as unknown as { Shiny: MockShiny }).Shiny = createMockShiny();

      const adapter = createAdapter();

      expect(adapter).toBeInstanceOf(ShinyAdapter);
    });

    it('should throw for unknown platforms', () => {
      expect(() => createAdapter()).toThrow(/Unsupported platform/);
    });

    it('should accept manifest option', () => {
      (window as unknown as { Shiny: MockShiny }).Shiny = createMockShiny();

      const manifest: DashboardManifest = {
        name: 'Test Dashboard',
        version: '1.0.0',
        description: 'A test dashboard',
      };

      const adapter = createAdapter({ manifest });

      expect(adapter).toBeInstanceOf(ShinyAdapter);
      expect(adapter.getCapabilityLevel()).toBe('level-1');
    });

    it('should accept enableActions option', () => {
      (window as unknown as { Shiny: MockShiny }).Shiny = createMockShiny();

      const adapter = createAdapter({ enableActions: true });

      expect(adapter.supportsActions()).toBe(true);
    });

    it('should pass through all config options', () => {
      (window as unknown as { Shiny: MockShiny }).Shiny = createMockShiny();

      const manifest: DashboardManifest = {
        name: 'Test',
        version: '1.0.0',
        description: 'Test',
      };

      const adapter = createAdapter({
        manifest,
        enableActions: true,
        debug: true,
        highlightColor: '#ff0000',
        highlightDuration: 5000,
      });

      expect(adapter).toBeInstanceOf(ShinyAdapter);
      expect(adapter.getCapabilityLevel()).toBe('level-2'); // Actions take precedence
    });

    it('should allow forcing a specific platform', () => {
      // Don't set up Shiny mock
      const adapter = createAdapter({ platform: 'shiny' });

      expect(adapter).toBeInstanceOf(ShinyAdapter);
    });
  });
});
