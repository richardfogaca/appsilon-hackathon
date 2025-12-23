import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, renderHook } from '@testing-library/react';
import { BridgeProvider, useBridge } from '@/providers/BridgeProvider';
import { createMockBridge } from '../mocks/bridge';

// Mock bridge-init
vi.mock('@/lib/bridge-init', () => ({
  initBridge: vi.fn(),
}));

import { initBridge } from '@/lib/bridge-init';

describe('BridgeProvider', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('provides bridge to children when available', () => {
    const mockBridge = createMockBridge();
    vi.mocked(initBridge).mockReturnValue(mockBridge);

    function TestChild() {
      const { bridge, isAvailable } = useBridge();
      return (
        <div>
          <span data-testid="available">{String(isAvailable)}</span>
          <span data-testid="bridge">{bridge ? 'has-bridge' : 'no-bridge'}</span>
        </div>
      );
    }

    render(
      <BridgeProvider>
        <TestChild />
      </BridgeProvider>
    );

    expect(screen.getByTestId('available').textContent).toBe('true');
    expect(screen.getByTestId('bridge').textContent).toBe('has-bridge');
  });

  it('provides null bridge when not available', () => {
    vi.mocked(initBridge).mockReturnValue(null);

    function TestChild() {
      const { bridge, isAvailable } = useBridge();
      return (
        <div>
          <span data-testid="available">{String(isAvailable)}</span>
          <span data-testid="bridge">{bridge ? 'has-bridge' : 'no-bridge'}</span>
        </div>
      );
    }

    render(
      <BridgeProvider>
        <TestChild />
      </BridgeProvider>
    );

    expect(screen.getByTestId('available').textContent).toBe('false');
    expect(screen.getByTestId('bridge').textContent).toBe('no-bridge');
  });

  it('passes config to initBridge', () => {
    const mockBridge = createMockBridge();
    vi.mocked(initBridge).mockReturnValue(mockBridge);

    render(
      <BridgeProvider config={{ debug: true, highlightColor: '#ff0000' }}>
        <div>child</div>
      </BridgeProvider>
    );

    expect(initBridge).toHaveBeenCalledWith({ debug: true, highlightColor: '#ff0000' });
  });
});

describe('useBridge', () => {
  it('throws when used outside provider', () => {
    expect(() => {
      renderHook(() => useBridge());
    }).toThrow('useBridge must be used within a BridgeProvider');
  });
});
