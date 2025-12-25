/**
 * LocateAgent
 *
 * Specialist agent for finding and highlighting UI elements.
 */

import { generateText, type CoreTool, type ToolResultPart } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import type { DashboardBridge } from '@shiny-ai/bridge';
import { createLocationTools } from '../../tools/ai-sdk/location';
import { createIntrospectionTools } from '../../tools/ai-sdk/introspection';
import { createNavigationTools } from '../../tools/ai-sdk/navigation';
import { LOCATE_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';
import { toAISDKContent, type MessageContent } from '../../types';

const FULL_SYSTEM_PROMPT = `${LOCATE_SYSTEM_PROMPT}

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
 * LocateAgent - Finds and highlights UI elements.
 *
 * Uses Claude Haiku 4.5 for fast responses.
 * Works at all capability levels.
 * Supports multimodal content (text + images).
 */
export const locateAgent = {
  name: 'LocateAgent',

  /**
   * Generate a response without tools (basic chat).
   */
  async generate(message: MessageContent): Promise<{ text: string }> {
    const { text } = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: toAISDKContent(message) }],
    });
    return { text };
  },

  /**
   * Generate a response with tools for locating elements.
   * Enables multi-turn tool calling for Level 2+ features.
   */
  async generateWithTools(
    message: MessageContent,
    bridge: DashboardBridge
  ): Promise<GenerateWithToolsResult> {
    const locationTools = createLocationTools(bridge);
    const introspectionTools = createIntrospectionTools(bridge);
    const navigationTools = createNavigationTools(bridge);

    const tools: Record<string, CoreTool> = {
      ...locationTools,
      getComponents: introspectionTools.getComponents,
      getCurrentContext: introspectionTools.getCurrentContext,
      navigateTo: navigationTools.navigateTo,
      getCurrentPath: navigationTools.getCurrentPath,
    };

    const result = await generateText({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: toAISDKContent(message) }],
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

};

export { LOCATE_SYSTEM_PROMPT, LOCATE_EXAMPLES, formatExamplesForPrompt } from './prompts';
