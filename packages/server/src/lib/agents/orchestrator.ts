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
  tourAgent,
  type ClassificationResult,
  type IntentCategory,
  type GenerateWithToolsResult,
  type MessageContent,
} from '@shiny-ai/agents';
import type { DashboardBridge } from '@shiny-ai/bridge';
import type { DashboardContext } from '@/types';

/**
 * Agent interface - minimal interface for Agents
 * Supports both basic generate() and tool-enabled generateWithTools()
 * Also supports streaming for non-tool agents (explainAgent)
 * Accepts MessageContent for multimodal support (text + images)
 */
export interface Agent {
  name: string;
  generate: (message: MessageContent) => Promise<{ text: string }>;
  generateWithTools?: (
    message: MessageContent,
    bridge: DashboardBridge
  ) => Promise<GenerateWithToolsResult>;
  stream?: (message: MessageContent) => AsyncGenerator<string>;
}

/**
 * Check if agent supports tool execution
 */
export function supportsTools(agent: Agent): agent is Agent & Required<Pick<Agent, 'generateWithTools'>> {
  return typeof agent.generateWithTools === 'function';
}

/**
 * Check if agent supports streaming
 */
export function supportsStreaming(agent: Agent): agent is Agent & Required<Pick<Agent, 'stream'>> {
  return typeof agent.stream === 'function';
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
  tour: tourAgent,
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
 * Chat message for conversation history
 * Content can be string or multimodal array
 */
export interface ChatMessage {
  role: string;
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

/**
 * Extract text from message content (handles both string and array)
 */
function getTextContent(content: ChatMessage['content']): string {
  if (typeof content === 'string') {
    return content;
  }
  return content
    .filter((part) => part.type === 'text' && part.text)
    .map((part) => part.text!)
    .join('\n');
}

/**
 * Strip images from conversation history for classification
 * The classifier only needs text content - images cause it to directly analyze
 * instead of returning JSON classification
 */
function stripImagesFromHistory(messages: ChatMessage[]): Array<{ role: string; content: string }> {
  return messages.map((msg) => ({
    role: msg.role,
    content: getTextContent(msg.content),
  }));
}

/**
 * Orchestrate a user request through the agent system
 *
 * 1. Classify intent via Router Agent
 * 2. Route to appropriate Specialist Agent
 * 3. Return the agent to use for response generation
 */
export async function orchestrate(
  userMessage: string,
  messages: ChatMessage[] = [],
  dashboardContext?: DashboardContext
): Promise<OrchestrationResult> {
  // Use default context if none provided
  const context = dashboardContext ?? DEFAULT_DASHBOARD_CONTEXT;

  // SHORT-CIRCUIT: If user attached an image, skip classifier and route directly to explain
  // The classifier doesn't reliably read the userAttachedImage flag from JSON context
  if (context.userAttachedImage) {
    const classification: ClassificationResult = {
      intent: 'explain',
      confidence: 0.95,
      entities: {},
      reasoning: 'User attached an image - routing to explain agent for visual analysis',
      requiresClarification: false,
    };
    const agent = getSpecialistAgent(classification.intent);
    return {
      classification,
      agent,
      requiresClarification: false,
    };
  }

  // Build conversation history context for classification
  // Strip images from history - classifier only needs text, images cause it to
  // directly analyze instead of returning JSON classification
  const historyContext = messages.length > 1
    ? { conversationHistory: stripImagesFromHistory(messages.slice(-6)) }
    : {};

  // Classify the intent (cast to Record for compatibility with agents package)
  const classification = await classifyIntent(
    userMessage,
    { ...context, ...historyContext } as unknown as Record<string, unknown>
  );

  console.log('[orchestrate] Classification result:', JSON.stringify(classification));

  // Check if clarification is needed
  // BUT for "locate" intent, let the agent handle cross-page searching
  // The locate agent has tools to search across ALL pages, so don't short-circuit
  if (
    (classification.requiresClarification || classification.intent === 'clarify') &&
    classification.intent !== 'locate'
  ) {
    return {
      classification,
      agent: null,
      requiresClarification: true,
      clarificationMessage:
        classification.clarificationQuestion ??
        'Could you please provide more details about what you would like to do?',
    };
  }

  console.log('[orchestrate] Passed clarification check for locate intent');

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

  console.log('[orchestrate] Returning agent:', agent.name, 'requiresClarification: false');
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
  dashboardContext?: DashboardContext,
  messages: ChatMessage[] = []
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

  // Include visible components so the agent knows what's on screen
  // Include dataBinding info so DataAgent knows which data source powers each component
  if (context.visibleComponents && context.visibleComponents.length > 0) {
    const componentSummary = context.visibleComponents
      .map((c) => {
        const name = c.label ?? c.id;
        const typeInfo = c.type ? ` (${c.type})` : '';
        const desc = c.description ? ` - ${c.description}` : '';
        // Include dataBinding if available
        const binding = (c as { dataBinding?: { source: string; fields: string[] } }).dataBinding;
        const bindingInfo = binding
          ? ` [data: ${binding.source}, fields: ${binding.fields.join(', ')}]`
          : '';
        return `  - ${name}${typeInfo}${bindingInfo}${desc}`;
      })
      .join('\n');
    contextLines.push(`\nVisible components on current page:\n${componentSummary}`);
  }

  // Include conversation history for context
  if (messages.length > 1) {
    // Include last few exchanges (excluding current message)
    const recentHistory = messages.slice(-6, -1);
    if (recentHistory.length > 0) {
      const historyText = recentHistory
        .map((m) => {
          const text = getTextContent(m.content);
          return `${m.role === 'user' ? 'User' : 'Assistant'}: ${text.slice(0, 200)}${text.length > 200 ? '...' : ''}`;
        })
        .join('\n');
      contextLines.push(`\nRecent conversation:\n${historyText}`);
    }
  }

  return contextLines.join('\n');
}
