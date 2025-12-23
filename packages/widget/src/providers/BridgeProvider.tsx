/**
 * BridgeProvider
 *
 * React context provider for the dashboard bridge.
 * Initializes the bridge on mount and provides it to children.
 */

import React, { createContext, useContext, useMemo } from 'react';
import { initBridge, type DashboardBridge } from '../lib/bridge-init';
import type { AdapterOptions } from '@shiny-ai/bridge';

interface BridgeContextValue {
  bridge: DashboardBridge | null;
  isAvailable: boolean;
}

const BridgeContext = createContext<BridgeContextValue | null>(null);

export interface BridgeProviderProps {
  children: React.ReactNode;
  config?: AdapterOptions;
}

/**
 * Provider component that initializes and provides the dashboard bridge.
 *
 * @example
 * ```tsx
 * <BridgeProvider config={{ debug: true }}>
 *   <App />
 * </BridgeProvider>
 * ```
 */
export function BridgeProvider({ children, config }: BridgeProviderProps): React.ReactElement {
  const value = useMemo<BridgeContextValue>(() => {
    const bridge = initBridge(config);
    return {
      bridge,
      isAvailable: bridge !== null,
    };
  }, [config]);

  return <BridgeContext.Provider value={value}>{children}</BridgeContext.Provider>;
}

/**
 * Hook to access the dashboard bridge.
 *
 * @returns The bridge context value
 * @throws Error if used outside of BridgeProvider
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { bridge, isAvailable } = useBridge();
 *
 *   if (!isAvailable) {
 *     return <div>Bridge not available</div>;
 *   }
 *
 *   return <button onClick={() => bridge.navigateTo('/home')}>Go Home</button>;
 * }
 * ```
 */
export function useBridge(): BridgeContextValue {
  const context = useContext(BridgeContext);

  if (context === null) {
    throw new Error('useBridge must be used within a BridgeProvider');
  }

  return context;
}
