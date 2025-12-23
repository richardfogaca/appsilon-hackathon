/**
 * NavigateAgent Tests
 *
 * Tests for the navigation specialist agent.
 */

import { describe, it, expect } from 'vitest';
import { navigateAgent, NAVIGATE_SYSTEM_PROMPT, NAVIGATION_EXAMPLES } from '../../src/specialists/navigate';

describe('NavigateAgent', () => {
  describe('agent definition', () => {
    it('should be defined with correct name', () => {
      expect(navigateAgent).toBeDefined();
      expect(navigateAgent.name).toBe('NavigateAgent');
    });

    it('should have generateWithTools method', () => {
      expect(navigateAgent.generateWithTools).toBeDefined();
      expect(typeof navigateAgent.generateWithTools).toBe('function');
    });
  });

  describe('system prompt', () => {
    it('should contain navigation guidelines', () => {
      expect(NAVIGATE_SYSTEM_PROMPT.toLowerCase()).toContain('navigate');
    });

    it('should mention fuzzy matching', () => {
      expect(NAVIGATE_SYSTEM_PROMPT.toLowerCase()).toContain('fuzzy');
    });

    it('should mention pages', () => {
      expect(NAVIGATE_SYSTEM_PROMPT.toLowerCase()).toContain('page');
    });
  });

  describe('examples', () => {
    it('should have at least 3 examples', () => {
      expect(NAVIGATION_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    });

    it('should have user and response in each example', () => {
      for (const example of NAVIGATION_EXAMPLES) {
        expect(example).toHaveProperty('user');
        expect(example).toHaveProperty('response');
      }
    });
  });
});
