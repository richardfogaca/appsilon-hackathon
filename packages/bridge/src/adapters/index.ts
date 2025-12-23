/**
 * Dashboard Adapters Module
 *
 * Platform-specific implementations of the DashboardBridge interface.
 */

// Shiny Adapter
export type { ShinyAdapterConfig } from './shiny';
export { ShinyAdapter } from './shiny';

// Factory
export type { Platform, AdapterOptions } from './factory';
export { detectPlatform, createAdapter } from './factory';
