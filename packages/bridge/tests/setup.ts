/**
 * Test setup file for Vitest.
 * Provides polyfills for browser APIs not available in jsdom.
 */

// Polyfill CSS.escape if not available
if (typeof CSS === 'undefined' || !CSS.escape) {
  (globalThis as unknown as { CSS: { escape: (value: string) => string } }).CSS = {
    escape: (value: string): string => {
      // Simple CSS.escape polyfill
      return value
        .replace(/([^\x20\x21\x23-\x26\x28-\x5B\x5D-\x7E])/g, '\\$1')
        .replace(/^([0-9])/, '\\3$1 ')
        .replace(/^-([0-9])/, '\\-\\3$1 ')
        .replace(/^(-|--)$/, '\\$1');
    },
  };
}

// Polyfill ResizeObserver if not available
if (typeof ResizeObserver === 'undefined') {
  class MockResizeObserver {
    private callback: ResizeObserverCallback;

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
    }

    observe(_target: Element): void {
      // No-op in tests
    }

    unobserve(_target: Element): void {
      // No-op in tests
    }

    disconnect(): void {
      // No-op in tests
    }
  }

  (globalThis as unknown as { ResizeObserver: typeof ResizeObserver }).ResizeObserver =
    MockResizeObserver as unknown as typeof ResizeObserver;
}
