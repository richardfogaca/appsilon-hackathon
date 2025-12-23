import { describe, it, expect, beforeEach, vi } from 'vitest';
import { initBridge, isBridgeAvailable } from '@/lib/bridge-init';
import { createMockBridge } from '../mocks/bridge';

// Mock the @shiny-ai/bridge module
vi.mock('@shiny-ai/bridge', () => ({
  detectPlatform: vi.fn(),
  createAdapter: vi.fn(),
}));

import { detectPlatform, createAdapter } from '@shiny-ai/bridge';

describe('bridge-init', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('isBridgeAvailable', () => {
    it('returns true when Shiny platform detected', () => {
      vi.mocked(detectPlatform).mockReturnValue('shiny');

      expect(isBridgeAvailable()).toBe(true);
    });

    it('returns false when platform is unknown', () => {
      vi.mocked(detectPlatform).mockReturnValue('unknown');

      expect(isBridgeAvailable()).toBe(false);
    });
  });

  describe('initBridge', () => {
    it('creates adapter when platform is available', () => {
      const mockBridge = createMockBridge();
      vi.mocked(detectPlatform).mockReturnValue('shiny');
      vi.mocked(createAdapter).mockReturnValue(mockBridge);

      const bridge = initBridge();

      expect(bridge).toBe(mockBridge);
      expect(createAdapter).toHaveBeenCalled();
    });

    it('returns null when platform is unknown', () => {
      vi.mocked(detectPlatform).mockReturnValue('unknown');

      const bridge = initBridge();

      expect(bridge).toBeNull();
      expect(createAdapter).not.toHaveBeenCalled();
    });

    it('passes options to createAdapter', () => {
      const mockBridge = createMockBridge();
      vi.mocked(detectPlatform).mockReturnValue('shiny');
      vi.mocked(createAdapter).mockReturnValue(mockBridge);

      initBridge({ debug: true, highlightColor: '#ff0000' });

      expect(createAdapter).toHaveBeenCalledWith({
        debug: true,
        highlightColor: '#ff0000',
      });
    });

    it('returns null and logs error when adapter creation fails', () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
      vi.mocked(detectPlatform).mockReturnValue('shiny');
      vi.mocked(createAdapter).mockImplementation(() => {
        throw new Error('Adapter failed');
      });

      const bridge = initBridge();

      expect(bridge).toBeNull();
      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });
});
