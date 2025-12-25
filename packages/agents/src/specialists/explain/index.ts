/**
 * ExplainAgent
 *
 * Specialist agent for explaining dashboard components, charts, and metrics.
 */

import { generateText, streamText } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { EXPLAIN_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';
import { toAISDKContent, type MessageContent } from '../../types';

const FULL_SYSTEM_PROMPT = `${EXPLAIN_SYSTEM_PROMPT}

## Examples

${formatExamplesForPrompt()}`;

/**
 * ExplainAgent - Answers questions about dashboard elements.
 *
 * Uses Claude Haiku 4.5 for fast responses.
 * Works at all capability levels with graceful degradation.
 * Supports multimodal content (text + images).
 */
export const explainAgent = {
  name: 'ExplainAgent',
  async generate(message: MessageContent): Promise<{ text: string }> {
    const { text } = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: toAISDKContent(message) }],
    });
    return { text };
  },

  async *stream(message: MessageContent): AsyncGenerator<string> {
    const result = streamText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: toAISDKContent(message) }],
    });

    for await (const chunk of result.textStream) {
      yield chunk;
    }
  },
};

export { EXPLAIN_SYSTEM_PROMPT, EXPLANATION_EXAMPLES, formatExamplesForPrompt } from './prompts';
