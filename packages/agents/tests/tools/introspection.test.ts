/**
 * Introspection Tools Tests
 *
 * TDD tests for introspection tools:
 * - getComponentsTool
 * - getCurrentContextTool
 * - getDataSchemaTool
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createMockBridge, createLevel3MockBridge, createRuntimeContext, getMock } from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

// Tools will be implemented after tests
import {
  getComponentsTool,
  getCurrentContextTool,
  getDataSchemaTool,
} from '../../src/tools/introspection';

describe('Introspection Tools', () => {
  let bridge: DashboardBridge;
  let runtimeContext: BridgeRuntimeContext;

  beforeEach(() => {
    bridge = createMockBridge();
    runtimeContext = createRuntimeContext(bridge);
  });

  // ===========================================================================
  // getComponentsTool
  // ===========================================================================

  describe('getComponentsTool', () => {
    it('should have correct id and description', () => {
      expect(getComponentsTool.id).toBe('getComponents');
      expect(getComponentsTool.description).toContain('component');
    });

    it('should return all components when no filter provided', async () => {
      const result = await getComponentsTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.count).toBe(3);
      expect(result.components).toHaveLength(3);
      expect(getMock(bridge.getComponents)).toHaveBeenCalled();
    });

    it('should filter components by type', async () => {
      const result = await getComponentsTool.execute({
        context: { type: 'chart' },
        runtimeContext,
      });

      expect(result.count).toBe(1);
      expect(result.components[0].type).toBe('chart');
    });

    it('should filter components by page', async () => {
      const result = await getComponentsTool.execute({
        context: { page: '/dashboard' },
        runtimeContext,
      });

      expect(result.count).toBe(3);
      expect(result.components.every(c => c.page === '/dashboard')).toBe(true);
    });

    it('should limit results when limit specified', async () => {
      const result = await getComponentsTool.execute({
        context: { limit: 2 },
        runtimeContext,
      });

      expect(result.count).toBe(2);
      expect(result.components).toHaveLength(2);
    });

    it('should combine type filter and limit', async () => {
      const result = await getComponentsTool.execute({
        context: { type: 'filter', limit: 1 },
        runtimeContext,
      });

      expect(result.count).toBe(1);
      expect(result.components[0].type).toBe('filter');
    });
  });

  // ===========================================================================
  // getCurrentContextTool
  // ===========================================================================

  describe('getCurrentContextTool', () => {
    it('should have correct id and description', () => {
      expect(getCurrentContextTool.id).toBe('getCurrentContext');
      expect(getCurrentContextTool.description).toContain('context');
    });

    it('should return current page and context', async () => {
      const result = await getCurrentContextTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.currentPage).toBe('/dashboard');
      expect(result.context).toBeDefined();
      expect(getMock(bridge.getCurrentContext)).toHaveBeenCalled();
    });

    it('should return visible component count', async () => {
      const result = await getCurrentContextTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.visibleComponentCount).toBe(2);
    });

    it('should return active filter count', async () => {
      const result = await getCurrentContextTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.activeFilterCount).toBe(1);
    });
  });

  // ===========================================================================
  // getDataSchemaTool
  // ===========================================================================

  describe('getDataSchemaTool', () => {
    it('should have correct id and description', () => {
      expect(getDataSchemaTool.id).toBe('getDataSchema');
      expect(getDataSchemaTool.description).toContain('data');
    });

    it('should return not supported for Level 0 bridge', async () => {
      const result = await getDataSchemaTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.supported).toBe(false);
      expect(result.schema).toBeNull();
    });

    it('should return schema for Level 3 bridge', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await getDataSchemaTool.execute({
        context: {},
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(result.schema).not.toBeNull();
      expect(result.schema?.sources).toHaveLength(1);
      expect(getMock(level3Bridge.getDataSchema)).toHaveBeenCalled();
    });

    it('should return source field details', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await getDataSchemaTool.execute({
        context: {},
        runtimeContext: level3Context,
      });

      expect(result.schema?.sources[0].fields).toBeDefined();
      expect(result.schema?.sources[0].fields.length).toBeGreaterThan(0);
    });
  });
});
