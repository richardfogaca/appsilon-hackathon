/**
 * Agent Orchestration Tests
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSpecialistAgent, SPECIALIST_AGENTS } from '../../src/lib/agents/orchestrator';
import type { IntentCategory } from '@shiny-ai/agents';

// Mock the agents module
vi.mock('@shiny-ai/agents', () => ({
  classifyIntent: vi.fn(),
  explainAgent: { name: 'ExplainAgent', generate: vi.fn(), stream: vi.fn() },
  navigateAgent: { name: 'NavigateAgent', generate: vi.fn(), stream: vi.fn() },
  locateAgent: { name: 'LocateAgent', generate: vi.fn(), stream: vi.fn() },
  actionAgent: { name: 'ActionAgent', generate: vi.fn(), stream: vi.fn() },
  dataAgent: { name: 'DataAgent', generate: vi.fn(), stream: vi.fn() },
}));

describe('Agent Orchestration', () => {
  describe('SPECIALIST_AGENTS', () => {
    it('maps explain intent to explainAgent', () => {
      expect(SPECIALIST_AGENTS.explain).toBeDefined();
      expect(SPECIALIST_AGENTS.explain.name).toBe('ExplainAgent');
    });

    it('maps navigate intent to navigateAgent', () => {
      expect(SPECIALIST_AGENTS.navigate).toBeDefined();
      expect(SPECIALIST_AGENTS.navigate.name).toBe('NavigateAgent');
    });

    it('maps locate intent to locateAgent', () => {
      expect(SPECIALIST_AGENTS.locate).toBeDefined();
      expect(SPECIALIST_AGENTS.locate.name).toBe('LocateAgent');
    });

    it('maps action intent to actionAgent', () => {
      expect(SPECIALIST_AGENTS.action).toBeDefined();
      expect(SPECIALIST_AGENTS.action.name).toBe('ActionAgent');
    });

    it('maps data intent to dataAgent', () => {
      expect(SPECIALIST_AGENTS.data).toBeDefined();
      expect(SPECIALIST_AGENTS.data.name).toBe('DataAgent');
    });
  });

  describe('getSpecialistAgent', () => {
    it('returns correct agent for explain intent', () => {
      const agent = getSpecialistAgent('explain');
      expect(agent?.name).toBe('ExplainAgent');
    });

    it('returns correct agent for navigate intent', () => {
      const agent = getSpecialistAgent('navigate');
      expect(agent?.name).toBe('NavigateAgent');
    });

    it('returns correct agent for locate intent', () => {
      const agent = getSpecialistAgent('locate');
      expect(agent?.name).toBe('LocateAgent');
    });

    it('returns correct agent for action intent', () => {
      const agent = getSpecialistAgent('action');
      expect(agent?.name).toBe('ActionAgent');
    });

    it('returns correct agent for data intent', () => {
      const agent = getSpecialistAgent('data');
      expect(agent?.name).toBe('DataAgent');
    });

    it('returns null for clarify intent', () => {
      const agent = getSpecialistAgent('clarify');
      expect(agent).toBeNull();
    });

    it('returns null for unknown intent', () => {
      const agent = getSpecialistAgent('unknown' as IntentCategory);
      expect(agent).toBeNull();
    });
  });
});
