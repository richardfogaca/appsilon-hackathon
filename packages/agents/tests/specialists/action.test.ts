/**
 * ActionAgent Tests
 *
 * Tests for the action specialist agent.
 */

import { describe, it, expect } from 'vitest';
import { actionAgent, ACTION_SYSTEM_PROMPT, ACTION_EXAMPLES } from '../../src/specialists/action';

describe('ActionAgent', () => {
  describe('agent definition', () => {
    it('should be defined with correct name', () => {
      expect(actionAgent).toBeDefined();
      expect(actionAgent.name).toBe('ActionAgent');
    });

    it('should have generateWithTools method', () => {
      expect(actionAgent.generateWithTools).toBeDefined();
      expect(typeof actionAgent.generateWithTools).toBe('function');
    });
  });

  describe('system prompt', () => {
    it('should contain action guidelines', () => {
      expect(ACTION_SYSTEM_PROMPT.toLowerCase()).toContain('action');
    });

    it('should mention validation', () => {
      expect(ACTION_SYSTEM_PROMPT.toLowerCase()).toContain('valid');
    });

    it('should handle capability levels', () => {
      expect(ACTION_SYSTEM_PROMPT.toLowerCase()).toContain('supported');
    });
  });

  describe('examples', () => {
    it('should have at least 3 examples', () => {
      expect(ACTION_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    });

    it('should have user and response in each example', () => {
      for (const example of ACTION_EXAMPLES) {
        expect(example).toHaveProperty('user');
        expect(example).toHaveProperty('response');
      }
    });
  });
});
