/**
 * Data Tools Tests
 *
 * TDD tests for data tools:
 * - queryDataTool
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  createMockBridge,
  createLevel3MockBridge,
  createRuntimeContext,
  getMock,
} from '../mocks/bridge';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { BridgeRuntimeContext } from '../../src/tools/bridge-context';

import { queryDataTool } from '../../src/tools/data';

describe('Data Tools', () => {
  let bridge: DashboardBridge;
  let runtimeContext: BridgeRuntimeContext;

  beforeEach(() => {
    bridge = createMockBridge();
    runtimeContext = createRuntimeContext(bridge);
  });

  // ===========================================================================
  // queryDataTool
  // ===========================================================================

  describe('queryDataTool', () => {
    it('should have correct id and description', () => {
      expect(queryDataTool.id).toBe('queryData');
      expect(queryDataTool.description.toLowerCase()).toContain('data');
    });

    it('should return not supported for Level 0 bridge', async () => {
      const result = await queryDataTool.execute({
        context: { source: 'sales_data' },
        runtimeContext,
      });

      expect(result.supported).toBe(false);
      expect(result.result).toBeNull();
      expect(result.rowCount).toBe(0);
    });

    it('should execute query on Level 3 bridge', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: { source: 'sales_data' },
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(result.result).not.toBeNull();
      expect(result.rowCount).toBe(3);
      expect(getMock(level3Bridge.queryData)).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'sales_data',
        })
      );
    });

    it('should pass filters to query', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: {
          source: 'sales_data',
          filters: [{ field: 'region', operator: 'eq', value: 'AMER' }],
        },
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(getMock(level3Bridge.queryData)).toHaveBeenCalledWith(
        expect.objectContaining({
          source: 'sales_data',
          filters: [{ field: 'region', operator: 'eq', value: 'AMER' }],
        })
      );
    });

    it('should pass aggregations to query', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: {
          source: 'sales_data',
          aggregations: [{ field: 'revenue', operation: 'sum' }],
        },
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(getMock(level3Bridge.queryData)).toHaveBeenCalledWith(
        expect.objectContaining({
          aggregations: [{ field: 'revenue', function: 'sum' }],
        })
      );
    });

    it('should pass groupBy to query', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: {
          source: 'sales_data',
          groupBy: ['region'],
        },
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(getMock(level3Bridge.queryData)).toHaveBeenCalledWith(
        expect.objectContaining({
          groupBy: ['region'],
        })
      );
    });

    it('should pass limit and offset to query', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: {
          source: 'sales_data',
          limit: 10,
          offset: 5,
        },
        runtimeContext: level3Context,
      });

      expect(result.supported).toBe(true);
      expect(getMock(level3Bridge.queryData)).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
          offset: 5,
        })
      );
    });

    it('should return data with metadata', async () => {
      const level3Bridge = createLevel3MockBridge();
      const level3Context = createRuntimeContext(level3Bridge);

      const result = await queryDataTool.execute({
        context: { source: 'sales_data' },
        runtimeContext: level3Context,
      });

      expect(result.result?.data).toHaveLength(3);
      expect(result.result?.metadata).toBeDefined();
    });
  });
});
