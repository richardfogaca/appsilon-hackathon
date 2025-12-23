/**
 * Router Agent Tests
 *
 * Integration tests for the Router Agent.
 */

import { describe, it, expect } from 'vitest';
import {
  classifyIntent,
  INTENT_TO_AGENT,
  routeToAgentTool,
  requestClarificationTool,
  type ClassificationResult,
} from '../../src/router';
import { CLASSIFICATION_EXAMPLES } from '../../src/router/prompts';

describe('Router Agent', () => {
  describe('router tools', () => {
    it('should have routeToAgent tool', () => {
      expect(routeToAgentTool).toBeDefined();
    });

    it('should have requestClarification tool', () => {
      expect(requestClarificationTool).toBeDefined();
    });
  });

  describe('classifyIntent', () => {
    it('should be a function', () => {
      expect(typeof classifyIntent).toBe('function');
    });
  });

  describe('INTENT_TO_AGENT mapping', () => {
    it('should map all intents correctly', () => {
      expect(INTENT_TO_AGENT.explain).toBe('ExplainAgent');
      expect(INTENT_TO_AGENT.navigate).toBe('NavigateAgent');
      expect(INTENT_TO_AGENT.action).toBe('ActionAgent');
      expect(INTENT_TO_AGENT.locate).toBe('LocateAgent');
      expect(INTENT_TO_AGENT.data).toBe('DataAgent');
      expect(INTENT_TO_AGENT.clarify).toBe('RouterAgent');
    });
  });

  describe('classification examples', () => {
    it('should have examples for all core intents', () => {
      const intentsInExamples = new Set(CLASSIFICATION_EXAMPLES.map((e) => e.classification.intent));

      expect(intentsInExamples.has('explain')).toBe(true);
      expect(intentsInExamples.has('navigate')).toBe(true);
      expect(intentsInExamples.has('action')).toBe(true);
      expect(intentsInExamples.has('locate')).toBe(true);
      expect(intentsInExamples.has('data')).toBe(true);
      expect(intentsInExamples.has('clarify')).toBe(true);
    });

    it('should have valid confidence values in examples', () => {
      for (const example of CLASSIFICATION_EXAMPLES) {
        expect(example.classification.confidence).toBeGreaterThanOrEqual(0);
        expect(example.classification.confidence).toBeLessThanOrEqual(1);
      }
    });

    it('should have clarificationQuestion when requiresClarification is true', () => {
      for (const example of CLASSIFICATION_EXAMPLES) {
        if (example.classification.requiresClarification) {
          expect(example.classification.clarificationQuestion).toBeDefined();
        }
      }
    });
  });
});
