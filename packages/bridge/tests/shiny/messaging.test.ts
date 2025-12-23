import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  sendToR,
  registerMessageHandler,
  executeActionViaR,
  createActionChannel,
  AI_ACTION_INPUT,
  AI_RESULT_MESSAGE,
} from '../../src/shiny/messaging';
import type { DashboardAction, ActionResult } from '../../src/protocol/types';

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

describe('Shiny Messaging', () => {
  let mockShiny: MockShiny;

  beforeEach(() => {
    mockShiny = createMockShiny();
    (window as unknown as { Shiny: MockShiny }).Shiny = mockShiny;
    vi.useFakeTimers();
  });

  afterEach(() => {
    delete (window as unknown as { Shiny?: MockShiny }).Shiny;
    vi.useRealTimers();
  });

  // ===========================================================================
  // sendToR
  // ===========================================================================

  describe('sendToR', () => {
    it('should send message via setInputValue', () => {
      sendToR('test_action', { value: 42 });

      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        AI_ACTION_INPUT,
        expect.objectContaining({
          type: 'test_action',
          data: { value: 42 },
        }),
        { priority: 'event' }
      );
    });

    it('should use __ai_assistant_action__ input', () => {
      sendToR('my_action', {});

      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        '__ai_assistant_action__',
        expect.anything(),
        expect.anything()
      );
    });

    it('should include timestamp in message', () => {
      const now = Date.now();
      vi.setSystemTime(now);

      sendToR('action', {});

      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ timestamp: now }),
        expect.anything()
      );
    });

    it('should not throw when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      expect(() => sendToR('action', {})).not.toThrow();
    });
  });

  // ===========================================================================
  // registerMessageHandler
  // ===========================================================================

  describe('registerMessageHandler', () => {
    it('should register custom message handler', () => {
      const handler = vi.fn();
      registerMessageHandler('my_type', handler);

      expect(mockShiny.addCustomMessageHandler).toHaveBeenCalledWith('my_type', handler);
    });

    it('should handle __ai_assistant_result__ messages', () => {
      const handler = vi.fn();
      registerMessageHandler(AI_RESULT_MESSAGE, handler);

      expect(mockShiny.addCustomMessageHandler).toHaveBeenCalledWith(
        '__ai_assistant_result__',
        handler
      );
    });

    it('should not throw when Shiny not available', () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;
      expect(() => registerMessageHandler('type', () => {})).not.toThrow();
    });
  });

  // ===========================================================================
  // executeActionViaR
  // ===========================================================================

  describe('executeActionViaR', () => {
    it('should send action to R', () => {
      const action: DashboardAction = {
        type: 'update_filter',
        params: { id: 'filter1', value: 'A' },
      };

      // Start the action (don't await - just verify it sends)
      executeActionViaR(action, { timeout: 100 });

      // Verify setInputValue was called
      expect(mockShiny.setInputValue).toHaveBeenCalledWith(
        AI_ACTION_INPUT,
        expect.objectContaining({
          type: 'update_filter',
        }),
        { priority: 'event' }
      );
    });

    it('should timeout after configured duration', async () => {
      const action: DashboardAction = {
        type: 'slow_action',
        params: {},
      };

      const promise = executeActionViaR(action, { timeout: 1000 });

      // Advance past timeout
      await vi.advanceTimersByTimeAsync(1100);

      const result = await promise;
      expect(result.success).toBe(false);
      expect(result.error).toContain('timed out');
    });

    it('should return error when Shiny not available', async () => {
      delete (window as unknown as { Shiny?: MockShiny }).Shiny;

      const action: DashboardAction = {
        type: 'test',
        params: {},
      };

      const result = await executeActionViaR(action);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Shiny');
    });
  });

  // ===========================================================================
  // createActionChannel
  // ===========================================================================

  describe('createActionChannel', () => {
    it('should create channel with send and receive', () => {
      const channel = createActionChannel();

      expect(channel).toHaveProperty('send');
      expect(channel).toHaveProperty('receive');
      expect(channel).toHaveProperty('close');
      expect(typeof channel.send).toBe('function');
      expect(typeof channel.receive).toBe('function');
      expect(typeof channel.close).toBe('function');
    });

    it('should send actions via the channel', () => {
      const channel = createActionChannel();

      channel.send({
        type: 'channel_action',
        params: { test: true },
      });

      expect(mockShiny.setInputValue).toHaveBeenCalled();
    });

    it('should set up message handler for receiving', () => {
      createActionChannel();

      // Verify that a message handler was registered
      expect(mockShiny.addCustomMessageHandler).toHaveBeenCalledWith(
        AI_RESULT_MESSAGE,
        expect.any(Function)
      );
    });

    it('should close the channel', () => {
      const channel = createActionChannel();
      expect(() => channel.close()).not.toThrow();
    });
  });
});
