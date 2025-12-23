/**
 * Test setup file for agent tools tests.
 * Configures global test utilities and mocks.
 */

import { vi, beforeEach, afterEach } from 'vitest';

// Reset all mocks before each test
beforeEach(() => {
  vi.clearAllMocks();
});

// Ensure clean state after each test
afterEach(() => {
  vi.resetAllMocks();
});
