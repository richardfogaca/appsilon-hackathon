import { describe, it, expect, vi } from 'vitest';
import { executeToolCall, ToolExecutor } from '@/lib/tool-executor';
import { createMockBridge } from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';

describe('executeToolCall', () => {
  let bridge: DashboardBridge;

  beforeEach(() => {
    bridge = createMockBridge();
  });

  describe('navigation tools', () => {
    it('executes navigateTo', async () => {
      vi.mocked(bridge.navigateTo).mockResolvedValue({ success: true, path: '/home' });

      const result = await executeToolCall(bridge, {
        toolName: 'navigateTo',
        args: { path: '/home' },
      });

      expect(bridge.navigateTo).toHaveBeenCalledWith('/home');
      expect(result).toEqual({ success: true, path: '/home' });
    });

    it('executes getCurrentPath', async () => {
      vi.mocked(bridge.getCurrentPath).mockReturnValue('/dashboard');

      const result = await executeToolCall(bridge, {
        toolName: 'getCurrentPath',
        args: {},
      });

      expect(bridge.getCurrentPath).toHaveBeenCalled();
      expect(result).toBe('/dashboard');
    });

    it('executes searchNavigation', async () => {
      const matches = [{ node: { path: '/sales', label: 'Sales' }, score: 0.9, matchType: 'exact' as const }];
      vi.mocked(bridge.searchNavigation).mockResolvedValue(matches);

      const result = await executeToolCall(bridge, {
        toolName: 'searchNavigation',
        args: { query: 'sales' },
      });

      expect(bridge.searchNavigation).toHaveBeenCalledWith('sales');
      expect(result).toEqual(matches);
    });
  });

  describe('UI manipulation tools', () => {
    it('executes highlightElement', async () => {
      vi.mocked(bridge.highlightElement).mockResolvedValue(undefined);

      const result = await executeToolCall(bridge, {
        toolName: 'highlightElement',
        args: { selector: '#btn1', options: { color: 'red' } },
      });

      expect(bridge.highlightElement).toHaveBeenCalledWith('#btn1', { color: 'red' });
      expect(result).toEqual({ success: true });
    });

    it('executes clearHighlights', async () => {
      vi.mocked(bridge.clearHighlights).mockResolvedValue(undefined);

      const result = await executeToolCall(bridge, {
        toolName: 'clearHighlights',
        args: {},
      });

      expect(bridge.clearHighlights).toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });

    it('executes scrollToElement', async () => {
      vi.mocked(bridge.scrollToElement).mockResolvedValue(undefined);

      const result = await executeToolCall(bridge, {
        toolName: 'scrollToElement',
        args: { selector: '#section2' },
      });

      expect(bridge.scrollToElement).toHaveBeenCalledWith('#section2');
      expect(result).toEqual({ success: true });
    });
  });

  describe('introspection tools', () => {
    it('executes getComponents', async () => {
      const components = [{ id: 'chart1', type: 'output', subtype: 'plot' }];
      vi.mocked(bridge.getComponents).mockResolvedValue(components);

      const result = await executeToolCall(bridge, {
        toolName: 'getComponents',
        args: {},
      });

      expect(bridge.getComponents).toHaveBeenCalled();
      expect(result).toEqual(components);
    });

    it('executes getCurrentContext', async () => {
      const context = {
        currentPath: '/',
        visibleComponents: [],
        activeInputs: [],
        activeFilters: {},
      };
      vi.mocked(bridge.getCurrentContext).mockResolvedValue(context);

      const result = await executeToolCall(bridge, {
        toolName: 'getCurrentContext',
        args: {},
      });

      expect(bridge.getCurrentContext).toHaveBeenCalled();
      expect(result).toEqual(context);
    });

    it('executes searchComponents', async () => {
      const matches = [{ component: { id: 'chart1' }, score: 0.8, matchReason: 'Label matches' }];
      vi.mocked(bridge.searchComponents).mockResolvedValue(matches);

      const result = await executeToolCall(bridge, {
        toolName: 'searchComponents',
        args: { query: 'chart' },
      });

      expect(bridge.searchComponents).toHaveBeenCalledWith('chart');
      expect(result).toEqual(matches);
    });
  });

  describe('action tools', () => {
    it('executes executeAction when supported', async () => {
      vi.mocked(bridge.supportsActions).mockReturnValue(true);
      vi.mocked(bridge.executeAction).mockResolvedValue({ success: true, data: { updated: true } });

      const result = await executeToolCall(bridge, {
        toolName: 'executeAction',
        args: { type: 'refresh-data', params: { force: true } },
      });

      expect(bridge.executeAction).toHaveBeenCalledWith({
        type: 'refresh-data',
        params: { force: true },
        targetComponent: undefined,
      });
      expect(result).toEqual({ success: true, data: { updated: true } });
    });

    it('returns error when actions not supported', async () => {
      vi.mocked(bridge.supportsActions).mockReturnValue(false);

      const result = await executeToolCall(bridge, {
        toolName: 'executeAction',
        args: { type: 'some-action', params: {} },
      });

      expect(result).toEqual({ success: false, error: 'Actions not supported' });
    });
  });

  describe('error handling', () => {
    it('returns error for unknown tool', async () => {
      const result = await executeToolCall(bridge, {
        toolName: 'unknownTool',
        args: {},
      });

      expect(result).toEqual({ success: false, error: 'Unknown tool: unknownTool' });
    });

    it('returns error when bridge method throws', async () => {
      vi.mocked(bridge.navigateTo).mockRejectedValue(new Error('Navigation failed'));

      const result = await executeToolCall(bridge, {
        toolName: 'navigateTo',
        args: { path: '/error' },
      });

      expect(result).toEqual({ success: false, error: 'Navigation failed' });
    });
  });
});

describe('ToolExecutor', () => {
  it('provides execute method bound to bridge', async () => {
    const bridge = createMockBridge();
    vi.mocked(bridge.getCurrentPath).mockReturnValue('/test');

    const executor = new ToolExecutor(bridge);
    const result = await executor.execute('getCurrentPath', {});

    expect(result).toBe('/test');
  });
});
