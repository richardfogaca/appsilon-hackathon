/**
 * Route Tools
 *
 * Tools for routing to specialist agents and requesting clarification.
 */

import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { IntentCategory, ExtractedEntities, INTENT_TO_AGENT } from './intent';

/**
 * Route to a specialist agent based on classified intent.
 */
export const routeToAgentTool = createTool({
  id: 'routeToAgent',
  description:
    'Route the user request to a specialist agent based on classified intent. Returns routing info for handoff.',
  inputSchema: z.object({
    intent: IntentCategory.describe('The classified intent category'),
    userMessage: z.string().describe('The original user message'),
    entities: ExtractedEntities.describe('Extracted entities from the request'),
    additionalContext: z.record(z.unknown()).optional().describe('Additional context to pass'),
  }),
  outputSchema: z.object({
    routed: z.boolean().describe('Whether the request was routed to another agent'),
    targetAgent: z.string().describe('Name of the target agent'),
    handoffMessage: z.string().describe('Message describing the handoff'),
  }),
  execute: async ({ context }) => {
    const { intent, entities } = context;

    const targetAgent = INTENT_TO_AGENT[intent];
    const routed = intent !== 'clarify';

    return {
      routed,
      targetAgent,
      handoffMessage: `Routing to ${targetAgent} with entities: ${JSON.stringify(entities)}`,
    };
  },
});

/**
 * Request clarification from the user when intent is ambiguous.
 */
export const requestClarificationTool = createTool({
  id: 'requestClarification',
  description:
    'Ask the user for clarification when the request is ambiguous or missing information.',
  inputSchema: z.object({
    originalMessage: z.string().describe('The original user message'),
    ambiguity: z.string().describe('Description of what is ambiguous'),
    suggestedQuestions: z.array(z.string()).describe('Suggested clarification questions'),
  }),
  outputSchema: z.object({
    clarificationNeeded: z.boolean().describe('Always true for this tool'),
    question: z.string().describe('The clarification question to ask'),
  }),
  execute: async ({ context }) => {
    const { suggestedQuestions } = context;

    const firstQuestion = suggestedQuestions[0];
    const question =
      firstQuestion !== undefined
        ? firstQuestion
        : 'Could you please provide more details about your request?';

    return {
      clarificationNeeded: true,
      question,
    };
  },
});
