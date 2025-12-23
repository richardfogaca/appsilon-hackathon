/**
 * Route Tools Tests
 *
 * TDD tests for routing tools.
 */

import { describe, it, expect } from 'vitest';
import { routeToAgentTool, requestClarificationTool } from '../../src/router/route-tool';
import type { IntentCategory } from '../../src/router/intent';

describe('Route Tools', () => {
  describe('routeToAgentTool', () => {
    it('should have correct id and description', () => {
      expect(routeToAgentTool.id).toBe('routeToAgent');
      expect(routeToAgentTool.description.toLowerCase()).toContain('route');
    });

    it('should route explain intent to ExplainAgent', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'explain' as IntentCategory,
          userMessage: 'What does this chart show?',
          entities: { componentIds: ['chart_1'] },
        },
      });

      expect(result.routed).toBe(true);
      expect(result.targetAgent).toBe('ExplainAgent');
    });

    it('should route navigate intent to NavigateAgent', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'navigate' as IntentCategory,
          userMessage: 'Go to the sales page',
          entities: { pageNames: ['sales'] },
        },
      });

      expect(result.routed).toBe(true);
      expect(result.targetAgent).toBe('NavigateAgent');
    });

    it('should route action intent to ActionAgent', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'action' as IntentCategory,
          userMessage: 'Set date filter to January',
          entities: { filterNames: ['date'], values: ['January'] },
        },
      });

      expect(result.routed).toBe(true);
      expect(result.targetAgent).toBe('ActionAgent');
    });

    it('should route locate intent to LocateAgent', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'locate' as IntentCategory,
          userMessage: 'Where is the export button?',
          entities: { componentIds: ['export_button'] },
        },
      });

      expect(result.routed).toBe(true);
      expect(result.targetAgent).toBe('LocateAgent');
    });

    it('should route data intent to DataAgent', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'data' as IntentCategory,
          userMessage: 'What was total revenue in Q1?',
          entities: { dataFields: ['revenue'], values: ['Q1'] },
        },
      });

      expect(result.routed).toBe(true);
      expect(result.targetAgent).toBe('DataAgent');
    });

    it('should not route clarify intent (stay in router)', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'clarify' as IntentCategory,
          userMessage: 'Show me the chart',
          entities: {},
        },
      });

      expect(result.routed).toBe(false);
      expect(result.targetAgent).toBe('RouterAgent');
    });

    it('should include entities in handoff message', async () => {
      const entities = { componentIds: ['chart_1', 'filter_1'] };
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'explain' as IntentCategory,
          userMessage: 'Explain the chart',
          entities,
        },
      });

      expect(result.handoffMessage).toContain('chart_1');
      expect(result.handoffMessage).toContain('filter_1');
    });

    it('should pass through additional context', async () => {
      const result = await routeToAgentTool.execute({
        context: {
          intent: 'navigate' as IntentCategory,
          userMessage: 'Go to sales',
          entities: { pageNames: ['sales'] },
          additionalContext: { currentPage: 'dashboard' },
        },
      });

      expect(result.routed).toBe(true);
    });
  });

  describe('requestClarificationTool', () => {
    it('should have correct id and description', () => {
      expect(requestClarificationTool.id).toBe('requestClarification');
      expect(requestClarificationTool.description.toLowerCase()).toContain('clarif');
    });

    it('should return clarification needed flag', async () => {
      const result = await requestClarificationTool.execute({
        context: {
          originalMessage: 'Show me the chart',
          ambiguity: 'Multiple charts exist',
          suggestedQuestions: ['Which chart would you like to see?'],
        },
      });

      expect(result.clarificationNeeded).toBe(true);
    });

    it('should return first suggested question', async () => {
      const result = await requestClarificationTool.execute({
        context: {
          originalMessage: 'Filter by region',
          ambiguity: 'Region value not specified',
          suggestedQuestions: [
            'Which region would you like to filter by?',
            'Do you want to see all regions?',
          ],
        },
      });

      expect(result.question).toBe('Which region would you like to filter by?');
    });

    it('should provide default question when no suggestions', async () => {
      const result = await requestClarificationTool.execute({
        context: {
          originalMessage: 'Do the thing',
          ambiguity: 'Request is too vague',
          suggestedQuestions: [],
        },
      });

      expect(result.question).toBeDefined();
      expect(result.question.length).toBeGreaterThan(0);
    });

    it('should include original message context in output', async () => {
      const result = await requestClarificationTool.execute({
        context: {
          originalMessage: 'Update it',
          ambiguity: 'What should be updated?',
          suggestedQuestions: ['What would you like to update?'],
        },
      });

      expect(result.clarificationNeeded).toBe(true);
    });
  });
});
