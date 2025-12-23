/**
 * Adapter Factory
 *
 * Auto-detects the dashboard platform and creates the appropriate adapter.
 */

import type { DashboardBridge, BridgeConfig } from '../protocol/interface';
import type { DataSchema } from '../protocol/types';
import type { DashboardManifest } from '../manifest/types';
import { ShinyAdapter, type ShinyAdapterConfig } from './shiny';

// =============================================================================
// Types
// =============================================================================

/**
 * Supported dashboard platforms.
 */
export type Platform = 'shiny' | 'unknown';

/**
 * Options for creating an adapter.
 */
export interface AdapterOptions extends BridgeConfig {
  /** Dashboard manifest for enhanced metadata */
  manifest?: DashboardManifest;
  /** Enable action execution (for Level 2) */
  enableActions?: boolean;
  /** Enable data query capability (for Level 3) */
  enableDataQueries?: boolean;
  /** Data schema describing available data sources */
  dataSchema?: DataSchema;
  /** Force a specific platform (skip auto-detection) */
  platform?: Platform;
  /** Action timeout in milliseconds */
  actionTimeout?: number;
}

// =============================================================================
// Platform Detection
// =============================================================================

/**
 * Detects the dashboard platform based on the page environment.
 *
 * @returns The detected platform
 *
 * @example
 * ```typescript
 * const platform = detectPlatform();
 * if (platform === 'shiny') {
 *   console.log('Running in a Shiny app');
 * }
 * ```
 */
export function detectPlatform(): Platform {
  // Check for Shiny global
  if (typeof window !== 'undefined') {
    const win = window as unknown as { Shiny?: unknown };
    if (win.Shiny !== undefined && win.Shiny !== null) {
      return 'shiny';
    }
  }

  // Check for Shiny-specific DOM elements
  if (typeof document !== 'undefined') {
    // Look for Shiny input/output classes
    const hasShinyInputs = document.querySelector('.shiny-bound-input') !== null;
    const hasShinyOutputs = document.querySelector(
      '.shiny-plot-output, .shiny-text-output, .shiny-html-output, .shiny-bound-output'
    ) !== null;

    if (hasShinyInputs || hasShinyOutputs) {
      return 'shiny';
    }
  }

  return 'unknown';
}

// =============================================================================
// Adapter Creation
// =============================================================================

/**
 * Creates an adapter for the detected or specified platform.
 *
 * @param options - Configuration options
 * @returns A DashboardBridge implementation for the platform
 * @throws Error if the platform is not supported
 *
 * @example
 * ```typescript
 * // Auto-detect platform
 * const adapter = createAdapter();
 *
 * // With manifest
 * const adapter = createAdapter({ manifest: dashboardManifest });
 *
 * // Force Shiny platform
 * const adapter = createAdapter({ platform: 'shiny' });
 * ```
 */
export function createAdapter(options: AdapterOptions = {}): DashboardBridge {
  const platform = options.platform ?? detectPlatform();

  switch (platform) {
    case 'shiny': {
      const shinyConfig: ShinyAdapterConfig = {};
      if (options.manifest !== undefined) shinyConfig.manifest = options.manifest;
      if (options.enableActions !== undefined) shinyConfig.enableActions = options.enableActions;
      if (options.actionTimeout !== undefined) shinyConfig.actionTimeout = options.actionTimeout;
      if (options.enableDataQueries !== undefined) shinyConfig.enableDataQueries = options.enableDataQueries;
      if (options.dataSchema !== undefined) shinyConfig.dataSchema = options.dataSchema;
      if (options.debug !== undefined) shinyConfig.debug = options.debug;
      if (options.highlightColor !== undefined) shinyConfig.highlightColor = options.highlightColor;
      if (options.highlightDuration !== undefined) shinyConfig.highlightDuration = options.highlightDuration;
      if (options.operationTimeout !== undefined) shinyConfig.operationTimeout = options.operationTimeout;
      return new ShinyAdapter(shinyConfig);
    }

    case 'unknown':
    default:
      throw new Error(
        `Unsupported platform: ${platform}. ` +
        'Make sure you are running in a supported dashboard environment (Shiny).'
      );
  }
}
