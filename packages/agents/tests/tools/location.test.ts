/**
 * Location Tools Tests
 *
 * TDD tests for location tools:
 * - searchComponentsTool
 * - highlightElementTool
 * - clearHighlightsTool
 * - scrollToElementTool
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { createMockBridge, createRuntimeContext, getMock } from '../mocks/bridge';
import type { DashboardBridge, ComponentMatch } from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

import {
  searchComponentsTool,
  highlightElementTool,
  clearHighlightsTool,
  scrollToElementTool,
} from '../../src/tools/location';

describe('Location Tools', () => {
  let bridge: DashboardBridge;
  let runtimeContext: BridgeRuntimeContext;

  beforeEach(() => {
    bridge = createMockBridge();
    runtimeContext = createRuntimeContext(bridge);
  });

  // ===========================================================================
  // searchComponentsTool
  // ===========================================================================

  describe('searchComponentsTool', () => {
    it('should have correct id and description', () => {
      expect(searchComponentsTool.id).toBe('searchComponents');
      expect(searchComponentsTool.description.toLowerCase()).toContain('search');
    });

    it('should search for components by query', async () => {
      const searchResults: ComponentMatch[] = [
        {
          component: {
            id: 'revenue_chart',
            type: 'chart',
            subtype: 'line',
            label: 'Revenue Trend',
            selector: '#revenue_chart',
          },
          score: 0.95,
          matchReason: 'label',
        },
      ];

      const searchingBridge = createMockBridge({
        searchComponents: vi.fn().mockResolvedValue(searchResults),
      });
      const searchingContext = createRuntimeContext(searchingBridge);

      const result = await searchComponentsTool.execute({
        context: { query: 'revenue' },
        runtimeContext: searchingContext,
      });

      expect(result.found).toBe(1);
      expect(result.matches).toHaveLength(1);
      expect(result.matches[0].component.id).toBe('revenue_chart');
      expect(getMock(searchingBridge.searchComponents)).toHaveBeenCalledWith(
        'revenue'
      );
    });

    it('should filter by type', async () => {
      const searchResults: ComponentMatch[] = [
        {
          component: { id: 'chart1', type: 'chart', selector: '#chart1' },
          score: 0.9,
          matchReason: 'type',
        },
        {
          component: { id: 'filter1', type: 'filter', selector: '#filter1' },
          score: 0.8,
          matchReason: 'type',
        },
      ];

      const searchingBridge = createMockBridge({
        searchComponents: vi.fn().mockResolvedValue(searchResults),
      });
      const searchingContext = createRuntimeContext(searchingBridge);

      const result = await searchComponentsTool.execute({
        context: { query: 'data', type: 'chart' },
        runtimeContext: searchingContext,
      });

      expect(result.found).toBe(1);
      expect(result.matches[0].component.type).toBe('chart');
    });

    it('should limit results', async () => {
      const searchResults: ComponentMatch[] = [
        { component: { id: 'c1', type: 'chart', selector: '#c1' }, score: 0.9, matchReason: '' },
        { component: { id: 'c2', type: 'chart', selector: '#c2' }, score: 0.8, matchReason: '' },
        { component: { id: 'c3', type: 'chart', selector: '#c3' }, score: 0.7, matchReason: '' },
      ];

      const searchingBridge = createMockBridge({
        searchComponents: vi.fn().mockResolvedValue(searchResults),
      });
      const searchingContext = createRuntimeContext(searchingBridge);

      const result = await searchComponentsTool.execute({
        context: { query: 'chart', limit: 2 },
        runtimeContext: searchingContext,
      });

      expect(result.found).toBe(2);
      expect(result.matches).toHaveLength(2);
    });

    it('should return empty array when no matches', async () => {
      const result = await searchComponentsTool.execute({
        context: { query: 'nonexistent' },
        runtimeContext,
      });

      expect(result.found).toBe(0);
      expect(result.matches).toHaveLength(0);
    });
  });

  // ===========================================================================
  // highlightElementTool
  // ===========================================================================

  describe('highlightElementTool', () => {
    it('should have correct id and description', () => {
      expect(highlightElementTool.id).toBe('highlightElement');
      expect(highlightElementTool.description.toLowerCase()).toContain('highlight');
    });

    it('should highlight element by selector', async () => {
      const result = await highlightElementTool.execute({
        context: { selector: '#revenue_chart' },
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(result.selector).toBe('#revenue_chart');
      expect(result.message).toContain('#revenue_chart');
      expect(getMock(bridge.highlightElement)).toHaveBeenCalledWith(
        '#revenue_chart',
        expect.any(Object)
      );
    });

    it('should apply custom highlight options', async () => {
      const result = await highlightElementTool.execute({
        context: {
          selector: '#date_filter',
          color: 'blue',
          highlightType: 'outline',
        },
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(getMock(bridge.highlightElement)).toHaveBeenCalledWith(
        '#date_filter',
        expect.objectContaining({
          color: 'blue',
          type: 'outline',
        })
      );
    });

    it('should auto-scroll to highlighted element', async () => {
      const result = await highlightElementTool.execute({
        context: {
          selector: '#sales_table',
          scrollTo: true,
        },
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(getMock(bridge.scrollToElement)).toHaveBeenCalledWith('#sales_table');
    });
  });

  // ===========================================================================
  // clearHighlightsTool
  // ===========================================================================

  describe('clearHighlightsTool', () => {
    it('should have correct id and description', () => {
      expect(clearHighlightsTool.id).toBe('clearHighlights');
      expect(clearHighlightsTool.description.toLowerCase()).toContain('highlight');
    });

    it('should clear all highlights', async () => {
      const result = await clearHighlightsTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(getMock(bridge.clearHighlights)).toHaveBeenCalled();
    });
  });

  // ===========================================================================
  // scrollToElementTool
  // ===========================================================================

  describe('scrollToElementTool', () => {
    it('should have correct id and description', () => {
      expect(scrollToElementTool.id).toBe('scrollToElement');
      expect(scrollToElementTool.description.toLowerCase()).toContain('scroll');
    });

    it('should scroll to element by selector', async () => {
      const result = await scrollToElementTool.execute({
        context: { selector: '#sales_table' },
        runtimeContext,
      });

      expect(result.success).toBe(true);
      expect(result.selector).toBe('#sales_table');
      expect(getMock(bridge.scrollToElement)).toHaveBeenCalledWith('#sales_table');
    });
  });
});
