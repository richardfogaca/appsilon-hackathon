/**
 * Agent Orchestration
 *
 * Routes user requests through Router Agent to Specialist Agents.
 */

import {
  classifyIntent,
  explainAgent,
  navigateAgent,
  locateAgent,
  actionAgent,
  dataAgent,
  type ClassificationResult,
  type IntentCategory,
  type GenerateWithToolsResult,
} from '@shiny-ai/agents';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { DashboardContext } from '@/types';

/**
 * Agent interface - minimal interface for Agents
 * Supports both basic generate() and tool-enabled generateWithTools()
 */
export interface Agent {
  name: string;
  generate: (message: string) => Promise<{ text: string }>;
  generateWithTools?: (
    message: string,
    bridge: DashboardBridge
  ) => Promise<GenerateWithToolsResult>;
}

/**
 * Check if agent supports tool execution
 */
export function supportsTools(agent: Agent): agent is Agent & Required<Pick<Agent, 'generateWithTools'>> {
  return typeof agent.generateWithTools === 'function';
}

/**
 * Mapping from intent to specialist agent
 */
export const SPECIALIST_AGENTS: Record<string, Agent> = {
  explain: explainAgent,
  navigate: navigateAgent,
  locate: locateAgent,
  action: actionAgent,
  data: dataAgent,
};

/**
 * Get the specialist agent for an intent
 */
export function getSpecialistAgent(intent: IntentCategory): Agent | null {
  if (intent === 'clarify') {
    return null;
  }

  return SPECIALIST_AGENTS[intent] ?? null;
}

/**
 * Orchestration result
 */
export interface OrchestrationResult {
  classification: ClassificationResult;
  agent: Agent | null;
  requiresClarification: boolean;
  clarificationMessage?: string;
}

/**
 * Default empty dashboard context for when none is provided
 */
const DEFAULT_DASHBOARD_CONTEXT: DashboardContext = {
  currentPage: 'unknown',
  visibleComponents: [],
  activeFilters: [],
};

/**
 * Orchestrate a user request through the agent system
 *
 * 1. Classify intent via Router Agent
 * 2. Route to appropriate Specialist Agent
 * 3. Return the agent to use for response generation
 */
export async function orchestrate(
  userMessage: string,
  dashboardContext?: DashboardContext
): Promise<OrchestrationResult> {
  // Use default context if none provided
  const context = dashboardContext ?? DEFAULT_DASHBOARD_CONTEXT;

  console.log('[orchestrate] Starting, message:', userMessage);
  console.log('[orchestrate] Context:', JSON.stringify(context).slice(0, 500));

  // Classify the intent (cast to Record for compatibility with agents package)
  const classification = await classifyIntent(
    userMessage,
    context as unknown as Record<string, unknown>
  );

  console.log('[orchestrate] Classification result:', JSON.stringify(classification));

  // Check if clarification is needed
  if (classification.requiresClarification || classification.intent === 'clarify') {
    return {
      classification,
      agent: null,
      requiresClarification: true,
      clarificationMessage:
        classification.clarificationQuestion ??
        'Could you please provide more details about what you would like to do?',
    };
  }

  // Check confidence threshold
  if (classification.confidence < 0.5) {
    return {
      classification,
      agent: null,
      requiresClarification: true,
      clarificationMessage: `I'm not sure I understand. ${classification.clarificationQuestion ?? 'Could you rephrase your request?'}`,
    };
  }

  // Get the specialist agent
  const agent = getSpecialistAgent(classification.intent);

  if (!agent) {
    return {
      classification,
      agent: null,
      requiresClarification: true,
      clarificationMessage: 'I could not find an appropriate agent to handle your request.',
    };
  }

  return {
    classification,
    agent,
    requiresClarification: false,
  };
}

/**
 * Build a prompt for the specialist agent with context
 */
export function buildSpecialistPrompt(
  userMessage: string,
  classification: ClassificationResult,
  dashboardContext?: DashboardContext
): string {
  const context = dashboardContext ?? DEFAULT_DASHBOARD_CONTEXT;

  const contextLines = [
    `User request: ${userMessage}`,
    `Classified intent: ${classification.intent}`,
    `Confidence: ${(classification.confidence * 100).toFixed(0)}%`,
  ];

  if (classification.entities.componentIds?.length) {
    contextLines.push(`Target components: ${classification.entities.componentIds.join(', ')}`);
  }

  if (classification.entities.pageNames?.length) {
    contextLines.push(`Target pages: ${classification.entities.pageNames.join(', ')}`);
  }

  if (context.currentPage && context.currentPage !== 'unknown') {
    contextLines.push(`Current page: ${context.currentPage}`);
  }

  if (context.activeFilters.length > 0) {
    const filterList = context.activeFilters
      .map((f) => `${f.label ?? f.id}: ${JSON.stringify(f.value)}`)
      .join(', ');
    contextLines.push(`Active filters: ${filterList}`);
  }

  return contextLines.join('\n');
}
