import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock crypto.randomUUID for session ID generation
Object.defineProperty(globalThis, 'crypto', {
  value: {
    randomUUID: () => 'test-session-id-' + Math.random().toString(36).slice(2),
  },
});

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'sessionStorage', {
  value: sessionStorageMock,
});

// Reset mocks between tests
beforeEach(() => {
  sessionStorageMock.clear();
  vi.clearAllMocks();
});
