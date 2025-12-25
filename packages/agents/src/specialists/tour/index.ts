/**
 * TourAgent
 *
 * Specialist agent for generating guided dashboard tours.
 */

import { generateObject } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';
import type { DashboardBridge } from '@shiny-ai/bridge';
import { TOUR_SYSTEM_PROMPT, formatExamplesForPrompt } from './prompts';
import type { MessageContent } from '../../types';

const FULL_SYSTEM_PROMPT = `${TOUR_SYSTEM_PROMPT}

## Examples

${formatExamplesForPrompt()}`;

/**
 * Schema for a single tour action.
 */
const TourActionSchema = z.object({
  type: z.enum(['navigate', 'highlight', 'scroll', 'clearHighlights']),
  params: z.object({
    path: z.string().optional(),
    selector: z.string().optional(),
    highlightType: z.enum(['pulse', 'spotlight', 'arrow', 'outline', 'tooltip']).optional(),
    label: z.string().optional(),
    duration: z.number().optional(),
  }),
});

/**
 * Schema for a single tour step.
 */
const TourStepSchema = z.object({
  stepNumber: z.number(),
  sectionName: z.string(),
  narration: z.string(),
  actions: z.array(TourActionSchema),
});

/**
 * Schema for a complete tour plan.
 */
const TourPlanSchema = z.object({
  title: z.string(),
  totalSteps: z.number(),
  steps: z.array(TourStepSchema),
});

export type TourAction = z.infer<typeof TourActionSchema>;
export type TourStep = z.infer<typeof TourStepSchema>;
export type TourPlan = z.infer<typeof TourPlanSchema>;

/**
 * TourAgent - Generates guided dashboard tours.
 *
 * Uses Claude Haiku for fast structured output generation.
 * Introspects dashboard to discover components and navigation.
 * Returns a structured TourPlan for client-side execution.
 */
export const tourAgent = {
  name: 'TourAgent',

  /**
   * Generate a tour plan for the dashboard.
   *
   * @param message - The user's request (e.g., "give me a tour")
   * @param bridge - Dashboard bridge for introspection
   * @returns Structured tour plan
   */
  async generateTourPlan(
    message: MessageContent,
    bridge: DashboardBridge
  ): Promise<TourPlan> {
    // Introspect dashboard to get current state
    const [components, navigationStructure, currentContext] = await Promise.all([
      bridge.getComponents(),
      bridge.getNavigationStructure(),
      bridge.getCurrentContext(),
    ]);

    // Build context for tour generation
    const dashboardContext = {
      currentPage: currentContext.currentPage,
      navigation: navigationStructure.map((n) => ({
        id: n.id,
        label: n.label,
        path: n.path,
        type: n.type,
      })),
      components: components.map((c) => ({
        id: c.id,
        type: c.type,
        subtype: c.subtype,
        selector: c.selector,
        label: c.label,
        page: c.page,
      })),
    };

    // Generate structured tour plan
    const { object: tourPlan } = await generateObject({
      model: anthropic('claude-haiku-4-5-20251001'),
      system: FULL_SYSTEM_PROMPT,
      prompt: `Generate a guided tour for this dashboard.

User request: ${typeof message === 'string' ? message : message.map((p) => (p.type === 'text' ? p.text : '')).join(' ')}

Dashboard Context:
${JSON.stringify(dashboardContext, null, 2)}

Create an engaging tour that covers the key features. Remember to:
- Start with a welcome
- Cover filters if present
- Highlight main charts and visualizations
- Keep narration concise for TTS
- Use selectors from the components list`,
      schema: TourPlanSchema,
    });

    return tourPlan;
  },

  /**
   * Basic generate method (for interface compatibility).
   * Returns a message indicating tour mode is being activated.
   */
  async generate(_message: MessageContent): Promise<{ text: string }> {
    return {
      text: 'Starting guided tour... Please wait while I prepare your personalized dashboard walkthrough.',
    };
  },
};

export { TOUR_SYSTEM_PROMPT, TOUR_EXAMPLES, formatExamplesForPrompt } from './prompts';
