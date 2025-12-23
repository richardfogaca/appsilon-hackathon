/**
 * Action Tools Tests
 *
 * TDD tests for action tools:
 * - getAvailableActionsTool
 * - executeActionTool
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  createMockBridge,
  createLevel2MockBridge,
  createRuntimeContext,
  getMock,
} from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

import {
  getAvailableActionsTool,
  executeActionTool,
} from '../../src/tools/action';

describe('Action Tools', () => {
  let bridge: DashboardBridge;
  let runtimeContext: BridgeRuntimeContext;

  beforeEach(() => {
    bridge = createMockBridge();
    runtimeContext = createRuntimeContext(bridge);
  });

  // ===========================================================================
  // getAvailableActionsTool
  // ===========================================================================

  describe('getAvailableActionsTool', () => {
    it('should have correct id and description', () => {
      expect(getAvailableActionsTool.id).toBe('getAvailableActions');
      expect(getAvailableActionsTool.description.toLowerCase()).toContain('action');
    });

    it('should return not supported for Level 0 bridge', async () => {
      const result = await getAvailableActionsTool.execute({
        context: {},
        runtimeContext,
      });

      expect(result.supported).toBe(false);
      expect(result.count).toBe(0);
      expect(result.actions).toHaveLength(0);
    });

    it('should return actions for Level 2 bridge', async () => {
      const level2Bridge = createLevel2MockBridge();
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await getAvailableActionsTool.execute({
        context: {},
        runtimeContext: level2Context,
      });

      expect(result.supported).toBe(true);
      expect(result.count).toBe(2);
      expect(result.actions).toHaveLength(2);
      expect(getMock(level2Bridge.getAvailableActions)).toHaveBeenCalled();
    });

    it('should filter actions by category', async () => {
      const level2Bridge = createLevel2MockBridge();
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await getAvailableActionsTool.execute({
        context: { category: 'update' },
        runtimeContext: level2Context,
      });

      expect(result.count).toBe(1);
      expect(result.actions[0].category).toBe('update');
    });

    it('should include action details', async () => {
      const level2Bridge = createLevel2MockBridge();
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await getAvailableActionsTool.execute({
        context: {},
        runtimeContext: level2Context,
      });

      const setFilterAction = result.actions.find((a) => a.id === 'set_filter');
      expect(setFilterAction).toBeDefined();
      expect(setFilterAction?.name).toBe('Set Filter');
      expect(setFilterAction?.parameters).toBeDefined();
      expect(setFilterAction?.parameters.length).toBeGreaterThan(0);
    });
  });

  // ===========================================================================
  // executeActionTool
  // ===========================================================================

  describe('executeActionTool', () => {
    it('should have correct id and description', () => {
      expect(executeActionTool.id).toBe('executeAction');
      expect(executeActionTool.description.toLowerCase()).toContain('action');
    });

    it('should return not supported for Level 0 bridge', async () => {
      const result = await executeActionTool.execute({
        context: {
          actionId: 'set_filter',
          parameters: { filterId: 'date_filter', value: '2024-01' },
        },
        runtimeContext,
      });

      expect(result.success).toBe(false);
      expect(result.result.error).toContain('not supported');
    });

    it('should execute action on Level 2 bridge', async () => {
      const level2Bridge = createLevel2MockBridge();
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await executeActionTool.execute({
        context: {
          actionId: 'set_filter',
          parameters: { filterId: 'date_filter', value: '2024-02' },
        },
        runtimeContext: level2Context,
      });

      expect(result.success).toBe(true);
      expect(result.result.success).toBe(true);
      expect(getMock(level2Bridge.executeAction)).toHaveBeenCalledWith({
        type: 'set_filter',
        params: { filterId: 'date_filter', value: '2024-02' },
      });
    });

    it('should handle action failure', async () => {
      const failingBridge = createLevel2MockBridge();
      (failingBridge.executeAction as ReturnType<typeof vi.fn>).mockResolvedValue({
        success: false,
        error: 'Invalid filter value',
      });
      const failingContext = createRuntimeContext(failingBridge);

      const result = await executeActionTool.execute({
        context: {
          actionId: 'set_filter',
          parameters: { filterId: 'date_filter', value: 'invalid' },
        },
        runtimeContext: failingContext,
      });

      expect(result.success).toBe(false);
      expect(result.result.error).toBe('Invalid filter value');
    });

    it('should validate action before execution when requested', async () => {
      const level2Bridge = createLevel2MockBridge();
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await executeActionTool.execute({
        context: {
          actionId: 'create_chart',
          parameters: { chartType: 'line', dataSource: 'sales' },
          validate: true,
        },
        runtimeContext: level2Context,
      });

      expect(result.success).toBe(true);
      expect(getMock(level2Bridge.validateAction)).toHaveBeenCalled();
    });

    it('should reject invalid action during validation', async () => {
      const level2Bridge = createLevel2MockBridge();
      (level2Bridge.validateAction as ReturnType<typeof vi.fn>).mockResolvedValue({
        valid: false,
        errors: [{ field: 'chartType', message: 'Invalid chart type', code: 'INVALID_VALUE' }],
        warnings: [],
      });
      const level2Context = createRuntimeContext(level2Bridge);

      const result = await executeActionTool.execute({
        context: {
          actionId: 'create_chart',
          parameters: { chartType: 'invalid', dataSource: 'sales' },
          validate: true,
        },
        runtimeContext: level2Context,
      });

      expect(result.success).toBe(false);
      expect(result.result.error).toContain('Invalid chart type');
    });
  });
});
