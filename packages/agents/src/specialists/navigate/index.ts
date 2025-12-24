/**
 * NavigateAgent
 *
 * Specialist agent for navigating around the dashboard.
 */

import { generateText, streamText, type CoreTool, type ToolResultPart } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import type { DashboardBridge } from '@shiny-ai/bridge';
import { createNavigationTools } from '../../tools/ai-sdk/navigation';
import { createIntrospectionTools } from '../../tools/ai-sdk/introspection';
import { NAVIGATE_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';

const FULL_SYSTEM_PROMPT = `${NAVIGATE_SYSTEM_PROMPT}

## Examples

${formatExamplesForPrompt()}`;

/**
 * Result from generateWithTools - includes text and tool call information.
 */
export interface GenerateWithToolsResult {
  text: string;
  toolCalls: Array<{
    toolName: string;
    toolCallId: string;
    args: Record<string, unknown>;
  }>;
  toolResults: ToolResultPart[];
}

/**
 * NavigateAgent - Helps users move around the dashboard.
 *
 * Uses Claude Haiku 4.5 for fast responses.
 * Works at all capability levels.
 */
export const navigateAgent = {
  name: 'NavigateAgent',

  /**
   * Generate a response without tools (basic chat).
   */
  async generate(message: string): Promise<{ text: string }> {
    const { text } = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: message,
    });
    return { text };
  },

  /**
   * Generate a response with tools for navigation.
   * Enables multi-turn tool calling for Level 2+ features.
   */
  async generateWithTools(
    message: string,
    bridge: DashboardBridge
  ): Promise<GenerateWithToolsResult> {
    const navigationTools = createNavigationTools(bridge);
    const introspectionTools = createIntrospectionTools(bridge);

    const tools: Record<string, CoreTool> = {
      ...navigationTools,
      getCurrentContext: introspectionTools.getCurrentContext,
    };

    const result = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: message,
      tools,
      maxSteps: 5,
    });

    return {
      text: result.text,
      toolCalls: result.toolCalls.map((tc) => ({
        toolName: tc.toolName,
        toolCallId: tc.toolCallId,
        args: tc.args as Record<string, unknown>,
      })),
      toolResults: result.toolResults,
    };
  },

  async *stream(message: string): AsyncGenerator<string> {
    const result = streamText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: message,
    });

    for await (const chunk of result.textStream) {
      yield chunk;
    }
  },

  async *streamWithTools(
    message: string,
    bridge: DashboardBridge
  ): AsyncGenerator<string> {
    const navigationTools = createNavigationTools(bridge);
    const introspectionTools = createIntrospectionTools(bridge);

    const tools: Record<string, CoreTool> = {
      ...navigationTools,
      getCurrentContext: introspectionTools.getCurrentContext,
    };

    const result = streamText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: message,
      tools,
      maxSteps: 5,
    });

    for await (const chunk of result.textStream) {
      yield chunk;
    }
  },
};

export { NAVIGATE_SYSTEM_PROMPT, NAVIGATION_EXAMPLES, formatExamplesForPrompt } from './prompts';
