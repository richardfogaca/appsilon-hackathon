/**
 * LocateAgent Tests
 *
 * Tests for the locate specialist agent.
 */

import { describe, it, expect } from 'vitest';
import { locateAgent, LOCATE_SYSTEM_PROMPT, LOCATE_EXAMPLES } from '../../src/specialists/locate';

describe('LocateAgent', () => {
  describe('agent definition', () => {
    it('should be defined with correct name', () => {
      expect(locateAgent).toBeDefined();
      expect(locateAgent.name).toBe('LocateAgent');
    });

    it('should have generateWithTools method', () => {
      expect(locateAgent.generateWithTools).toBeDefined();
      expect(typeof locateAgent.generateWithTools).toBe('function');
    });
  });

  describe('system prompt', () => {
    it('should contain locate guidelines', () => {
      expect(LOCATE_SYSTEM_PROMPT.toLowerCase()).toContain('find');
    });

    it('should mention highlighting', () => {
      expect(LOCATE_SYSTEM_PROMPT.toLowerCase()).toContain('highlight');
    });

    it('should mention scrolling', () => {
      expect(LOCATE_SYSTEM_PROMPT.toLowerCase()).toContain('scroll');
    });
  });

  describe('examples', () => {
    it('should have at least 3 examples', () => {
      expect(LOCATE_EXAMPLES.length).toBeGreaterThanOrEqual(3);
    });

    it('should have user and response in each example', () => {
      for (const example of LOCATE_EXAMPLES) {
        expect(example).toHaveProperty('user');
        expect(example).toHaveProperty('response');
      }
    });
  });
});
