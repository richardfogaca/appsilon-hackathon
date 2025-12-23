/**
 * Intent Classification Tests
 *
 * Tests for intent types and Zod schemas.
 */

import { describe, it, expect } from 'vitest';
import {
  IntentCategory,
  ExtractedEntities,
  ClassificationResult,
  AgentName,
  INTENT_TO_AGENT,
} from '../../src/router/intent';

describe('Intent Classification Schemas', () => {
  describe('IntentCategory', () => {
    it('should accept valid intent categories', () => {
      const intents = ['explain', 'navigate', 'action', 'locate', 'data', 'clarify'];
      for (const intent of intents) {
        expect(IntentCategory.parse(intent)).toBe(intent);
      }
    });

    it('should reject invalid intent categories', () => {
      expect(() => IntentCategory.parse('invalid')).toThrow();
      expect(() => IntentCategory.parse('')).toThrow();
      expect(() => IntentCategory.parse(123)).toThrow();
    });
  });

  describe('ExtractedEntities', () => {
    it('should accept empty entities', () => {
      const result = ExtractedEntities.parse({});
      expect(result).toEqual({});
    });

    it('should accept partial entities', () => {
      const result = ExtractedEntities.parse({
        componentIds: ['chart_1', 'filter_1'],
      });
      expect(result.componentIds).toEqual(['chart_1', 'filter_1']);
      expect(result.pageNames).toBeUndefined();
    });

    it('should accept full entities', () => {
      const entities = {
        componentIds: ['revenue_chart'],
        pageNames: ['sales', 'dashboard'],
        filterNames: ['date_filter'],
        dataFields: ['revenue', 'quantity'],
        values: ['2024-01', 100],
      };
      const result = ExtractedEntities.parse(entities);
      expect(result).toEqual(entities);
    });

    it('should accept entities with mixed value types', () => {
      const result = ExtractedEntities.parse({
        values: ['string', 123, true, null, { nested: 'object' }],
      });
      expect(result.values).toHaveLength(5);
    });
  });

  describe('ClassificationResult', () => {
    it('should accept valid classification result', () => {
      const classification = {
        intent: 'explain',
        confidence: 0.95,
        entities: { componentIds: ['chart_1'] },
        reasoning: 'User is asking about a chart',
        requiresClarification: false,
      };
      const result = ClassificationResult.parse(classification);
      expect(result.intent).toBe('explain');
      expect(result.confidence).toBe(0.95);
    });

    it('should accept classification with clarification', () => {
      const classification = {
        intent: 'clarify',
        confidence: 0.4,
        entities: {},
        reasoning: 'Request is ambiguous',
        requiresClarification: true,
        clarificationQuestion: 'Did you mean the sales chart or the revenue chart?',
      };
      const result = ClassificationResult.parse(classification);
      expect(result.requiresClarification).toBe(true);
      expect(result.clarificationQuestion).toBeDefined();
    });

    it('should enforce confidence bounds', () => {
      const base = {
        intent: 'explain',
        entities: {},
        reasoning: 'test',
        requiresClarification: false,
      };

      expect(() => ClassificationResult.parse({ ...base, confidence: -0.1 })).toThrow();
      expect(() => ClassificationResult.parse({ ...base, confidence: 1.1 })).toThrow();
      expect(ClassificationResult.parse({ ...base, confidence: 0 }).confidence).toBe(0);
      expect(ClassificationResult.parse({ ...base, confidence: 1 }).confidence).toBe(1);
    });

    it('should require all mandatory fields', () => {
      expect(() => ClassificationResult.parse({})).toThrow();
      expect(() =>
        ClassificationResult.parse({
          intent: 'explain',
          confidence: 0.9,
        })
      ).toThrow();
    });
  });

  describe('AgentName', () => {
    it('should accept valid agent names', () => {
      const agents = [
        'ExplainAgent',
        'NavigateAgent',
        'ActionAgent',
        'LocateAgent',
        'DataAgent',
        'RouterAgent',
      ];
      for (const agent of agents) {
        expect(AgentName.parse(agent)).toBe(agent);
      }
    });
  });

  describe('INTENT_TO_AGENT mapping', () => {
    it('should map all intents to agents', () => {
      expect(INTENT_TO_AGENT.explain).toBe('ExplainAgent');
      expect(INTENT_TO_AGENT.navigate).toBe('NavigateAgent');
      expect(INTENT_TO_AGENT.action).toBe('ActionAgent');
      expect(INTENT_TO_AGENT.locate).toBe('LocateAgent');
      expect(INTENT_TO_AGENT.data).toBe('DataAgent');
      expect(INTENT_TO_AGENT.clarify).toBe('RouterAgent');
    });

    it('should have mapping for all intent categories', () => {
      const intents: Array<'explain' | 'navigate' | 'action' | 'locate' | 'data' | 'clarify'> = [
        'explain',
        'navigate',
        'action',
        'locate',
        'data',
        'clarify',
      ];
      for (const intent of intents) {
        expect(INTENT_TO_AGENT[intent]).toBeDefined();
      }
    });
  });
});
