/**
 * ExplainAgent Tests
 *
 * Tests for the explanation specialist agent.
 */

import { describe, it, expect } from 'vitest';
import { explainAgent, EXPLAIN_SYSTEM_PROMPT, EXPLANATION_EXAMPLES } from '../../src/specialists/explain';

describe('ExplainAgent', () => {
  describe('agent definition', () => {
    it('should be defined with correct name', () => {
      expect(explainAgent).toBeDefined();
      expect(explainAgent.name).toBe('ExplainAgent');
    });

    it('should have generate method', () => {
      expect(explainAgent.generate).toBeDefined();
      expect(typeof explainAgent.generate).toBe('function');
    });
  });

  describe('system prompt', () => {
    it('should contain explanation guidelines', () => {
      expect(EXPLAIN_SYSTEM_PROMPT.toLowerCase()).toContain('explain');
    });

    it('should mention components', () => {
      expect(EXPLAIN_SYSTEM_PROMPT.toLowerCase()).toContain('component');
    });

    it('should mention charts', () => {
      expect(EXPLAIN_SYSTEM_PROMPT.toLowerCase()).toContain('chart');
    });
  });

  describe('examples', () => {
    it('should have at least 3 examples', () => {
      expect(EXPLANATION_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    });

    it('should have user and response in each example', () => {
      for (const example of EXPLANATION_EXAMPLES) {
        expect(example).toHaveProperty('user');
        expect(example).toHaveProperty('response');
      }
    });
  });
});
