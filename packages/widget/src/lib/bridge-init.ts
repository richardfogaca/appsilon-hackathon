/**
 * Bridge Initialization
 *
 * Detects the dashboard platform and creates the bridge adapter.
 */

import { detectPlatform, createAdapter, type DashboardBridge, type AdapterOptions } from '@shiny-ai/bridge';

export type { DashboardBridge } from '@shiny-ai/bridge';
export type { AdapterOptions } from '@shiny-ai/bridge';

/**
 * Check if a compatible dashboard bridge is available.
 *
 * @returns true if running in a supported dashboard platform
 */
export function isBridgeAvailable(): boolean {
  const platform = detectPlatform();
  return platform !== 'unknown';
}

/**
 * Initialize the dashboard bridge.
 *
 * @param options - Bridge configuration options including manifest and enableActions
 * @returns The initialized bridge, or null if not available
 */
export function initBridge(options: AdapterOptions = {}): DashboardBridge | null {
  const platform = detectPlatform();

  if (platform === 'unknown') {
    console.log('[Widget] Platform is unknown, returning null');
    return null;
  }

  try {
    const adapter = createAdapter(options);
    return adapter;
  } catch (error) {
    console.error('[Widget] Failed to initialize bridge:', error);
    return null;
  }
}
