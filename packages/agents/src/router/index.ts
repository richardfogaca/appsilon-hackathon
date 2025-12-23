/**
 * Router Agent
 *
 * Entry point that classifies user intent and routes to specialist agents.
 */

import { generateText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { ROUTER_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';
import type { ClassificationResult } from './intent';

/**
 * System prompt with classification examples.
 */
const FULL_SYSTEM_PROMPT = `${ROUTER_SYSTEM_PROMPT}

## Examples

${formatExamplesForPrompt()}

## Response Format

Always respond with a JSON object containing:
- intent: one of 'explain', 'navigate', 'action', 'locate', 'data', 'clarify'
- confidence: number between 0 and 1
- entities: object with componentIds, pageNames, filterNames, dataFields, values (all optional arrays)
- reasoning: brief explanation of classification
- requiresClarification: boolean
- clarificationQuestion: optional string if clarification needed`;

/**
 * Classify user intent from a message.
 *
 * @param userMessage - The user's message to classify
 * @param dashboardContext - Optional dashboard context for better classification
 * @returns Classification result with intent, confidence, and entities
 */
export async function classifyIntent(
  userMessage: string,
  dashboardContext?: Record<string, unknown>
): Promise<ClassificationResult> {
  const contextPrefix = dashboardContext
    ? `Dashboard context: ${JSON.stringify(dashboardContext)}\n\n`
    : '';

  try {
    const { text } = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: `${contextPrefix}User request: ${userMessage}`,
    });

    console.log('[classifyIntent] Raw response:', text);

    // Try to extract JSON from the response
    // Handle markdown code blocks (```json ... ```)
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch?.[1]) {
      const jsonStr = codeBlockMatch[1].trim();
      const parsed = JSON.parse(jsonStr) as ClassificationResult;
      return parsed;
    }

    // Fall back to finding JSON object (non-greedy for nested objects)
    const jsonMatch = text.match(/\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as ClassificationResult;
      return parsed;
    }

    console.log('[classifyIntent] No JSON found in response');
  } catch (error) {
    console.error('[classifyIntent] Error calling LLM:', error);
  }

  // Default fallback if parsing fails
  return {
    intent: 'clarify',
    confidence: 0.3,
    entities: {},
    reasoning: 'Could not parse classification response',
    requiresClarification: true,
    clarificationQuestion: 'I did not understand your request. Could you please rephrase it?',
  };
}

// Re-export types and tools
export * from './intent';
export { ROUTER_SYSTEM_PROMPT, CLASSIFICATION_EXAMPLES, formatExamplesForPrompt } from './prompts';
export { routeToAgentTool, requestClarificationTool } from './route-tool';
