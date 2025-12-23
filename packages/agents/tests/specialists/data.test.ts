/**
 * DataAgent Tests
 *
 * Tests for the data specialist agent.
 */

import { describe, it, expect } from 'vitest';
import { dataAgent, DATA_SYSTEM_PROMPT, DATA_EXAMPLES } from '../../src/specialists/data';

describe('DataAgent', () => {
  describe('agent definition', () => {
    it('should be defined with correct name', () => {
      expect(dataAgent).toBeDefined();
      expect(dataAgent.name).toBe('DataAgent');
    });

    it('should have generateWithTools method', () => {
      expect(dataAgent.generateWithTools).toBeDefined();
      expect(typeof dataAgent.generateWithTools).toBe('function');
    });
  });

  describe('system prompt', () => {
    it('should contain data query guidelines', () => {
      expect(DATA_SYSTEM_PROMPT.toLowerCase()).toContain('data');
    });

    it('should mention schema awareness', () => {
      expect(DATA_SYSTEM_PROMPT.toLowerCase()).toContain('schema');
    });

    it('should handle capability levels', () => {
      expect(DATA_SYSTEM_PROMPT.toLowerCase()).toContain('level');
    });
  });

  describe('examples', () => {
    it('should have at least 3 examples', () => {
      expect(DATA_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    });

    it('should have user and response in each example', () => {
      for (const example of DATA_EXAMPLES) {
        expect(example).toHaveProperty('user');
        expect(example).toHaveProperty('response');
      }
    });
  });
});
