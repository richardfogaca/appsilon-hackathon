/**
 * DataAgent
 *
 * Specialist agent for querying and analyzing dashboard data.
 */

import { generateText, type CoreTool, type ToolResultPart } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import type { DashboardBridge } from '@shiny-ai/bridge';
import { createDataTools } from '../../tools/ai-sdk/data';
import { createIntrospectionTools } from '../../tools/ai-sdk/introspection';
import { createActionTools } from '../../tools/ai-sdk/action';
import { DATA_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';
import { toAISDKContent, type MessageContent } from '../../types';

const FULL_SYSTEM_PROMPT = `${DATA_SYSTEM_PROMPT}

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
 * DataAgent - Queries and analyzes dashboard data.
 *
 * Uses Claude Haiku 4.5 for fast responses.
 * Requires Level 3 capability for full data query functionality.
 * Provides context-based insights at lower levels.
 * Supports multimodal content (text + images).
 */
export const dataAgent = {
  name: 'DataAgent',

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
   * Generate a response with tools for data queries.
   * Enables multi-turn tool calling for Level 3 features.
   */
  async generateWithTools(
    message: MessageContent,
    bridge: DashboardBridge
  ): Promise<GenerateWithToolsResult> {
    const dataTools = createDataTools(bridge);
    const introspectionTools = createIntrospectionTools(bridge);
    const actionTools = createActionTools(bridge);

    const tools: Record<string, CoreTool> = {
      ...dataTools,
      getComponents: introspectionTools.getComponents,
      getCurrentContext: introspectionTools.getCurrentContext,
      // Allow executing query-related actions like get_query_sql
      executeAction: actionTools.executeAction,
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

export { DATA_SYSTEM_PROMPT, DATA_EXAMPLES, formatExamplesForPrompt } from './prompts';
