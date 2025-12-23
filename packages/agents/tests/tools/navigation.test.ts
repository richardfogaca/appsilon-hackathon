/**
 * Navigation Tools Tests
 *
 * TDD tests for navigation tools:
 * - getNavigationTreeTool
 * - navigateToTool
 * - getCurrentPathTool
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createMockBridge, createRuntimeContext, getMock } from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

import {
  getNavigationTreeTool,
  navigateToTool,
  getCurrentPathTool,
} from '../../src/tools/navigation';

describe('Navigation Tools', () => {
  let bridge: DashboardBridge;
  let runtimeContext: BridgeRuntimeContext;

  beforeEach(() => {
    bridge = createMockBridge();
    runtimeContext = createRuntimeContext(bridge);
  });

  // ===========================================================================
  // getNavigationTreeTool
  // ===========================================================================

  describe('getNavigationTreeTool', () => {
    it('should have correct id and description', () => {
      expect(getNavigationTreeTool.id).toBe('getNavigationTree');
      expect(getNavigationTreeTool.description).toContain('navigation');
    });

    it('should return full navigation structure', async () => {
      const result = await getNavigationTreeTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.count).toBe(3);
      expect(result.tree).toHaveLength(3);
      expect(getMock(bridge.getNavigationStructure)).toHaveBeenCalled();
    });

    it('should include node details', async () => {
      const result = await getNavigationTreeTool.execute({
        context: {},
        runtimeContext,
      });

      const dashboardNode = result.tree.find((n) => n.id === 'dashboard');
      expect(dashboardNode).toBeDefined();
      expect(dashboardNode?.label).toBe('Dashboard');
      expect(dashboardNode?.path).toBe('/dashboard');
      expect(dashboardNode?.type).toBe('page');
    });

    it('should include nested children', async () => {
      const result = await getNavigationTreeTool.execute({
        context: {},
        runtimeContext,
      });

      const analyticsNode = result.tree.find((n) => n.id === 'analytics');
      expect(analyticsNode?.children).toBeDefined();
      expect(analyticsNode?.children).toHaveLength(1);
      expect(analyticsNode?.children?.[0].id).toBe('regional');
    });
  });

  // ===========================================================================
  // navigateToTool
  // ===========================================================================

  describe('navigateToTool', () => {
    it('should have correct id and description', () => {
      expect(navigateToTool.id).toBe('navigateTo');
      expect(navigateToTool.description.toLowerCase()).toContain('navigate');
    });

    it('should navigate to path successfully', async () => {
      const result = await navigateToTool.execute({
        context: { path: '/analytics' },
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(result.newPath).toBe('/dashboard');
      expect(result.error).toBeNull();
      expect(getMock(bridge.navigateTo)).toHaveBeenCalledWith('/analytics');
    });

    it('should handle navigation failure', async () => {
      const failingBridge = createMockBridge({
        navigateTo: vi.fn().mockResolvedValue({
          success: false,
          error: 'Page not found',
        }),
      });
      const failingContext = createRuntimeContext(failingBridge);

      const result = await navigateToTool.execute({
        context: { path: '/nonexistent' },
        runtimeContext: failingContext,
      });

      expect(result.success).toBe(false);
      expect(result.newPath).toBeNull();
      expect(result.error).toBe('Page not found');
    });

    it('should support fuzzy navigation via search', async () => {
      const searchingBridge = createMockBridge({
        searchNavigation: vi.fn().mockResolvedValue([
          { node: { id: 'analytics', path: '/analytics' }, score: 0.9 },
        ]),
        navigateTo: vi.fn().mockResolvedValue({
          success: true,
          newPath: '/analytics',
        }),
      });
      const searchingContext = createRuntimeContext(searchingBridge);

      const result = await navigateToTool.execute({
        context: { path: 'analytic', fuzzy: true },
        runtimeContext: searchingContext,
      });

      expect(result.success).toBe(true);
      expect(getMock(searchingBridge.searchNavigation)).toHaveBeenCalledWith(
        'analytic'
      );
    });
  });

  // ===========================================================================
  // getCurrentPathTool
  // ===========================================================================

  describe('getCurrentPathTool', () => {
    it('should have correct id and description', () => {
      expect(getCurrentPathTool.id).toBe('getCurrentPath');
      expect(getCurrentPathTool.description).toContain('path');
    });

    it('should return current path', async () => {
      const result = await getCurrentPathTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.path).toBe('/dashboard');
      expect(getMock(bridge.getCurrentPath)).toHaveBeenCalled();
    });
  });
});
