/**
 * Intent Classification Types
 *
 * Zod schemas for router intent classification and entity extraction.
 */

import { z } from 'zod';

/**
 * Intent categories for routing user requests.
 */
export const IntentCategory = z.enum([
  'explain',
  'navigate',
  'action',
  'locate',
  'data',
  'tour',
  'clarify',
]);
export type IntentCategory = z.infer<typeof IntentCategory>;

/**
 * Entities extracted from user requests.
 */
export const ExtractedEntities = z.object({
  componentIds: z.array(z.string()).optional(),
  pageNames: z.array(z.string()).optional(),
  filterNames: z.array(z.string()).optional(),
  dataFields: z.array(z.string()).optional(),
  values: z.array(z.unknown()).optional(),
});
export type ExtractedEntities = z.infer<typeof ExtractedEntities>;

/**
 * Result of intent classification.
 */
export const ClassificationResult = z.object({
  intent: IntentCategory,
  confidence: z.number().min(0).max(1),
  entities: ExtractedEntities,
  reasoning: z.string(),
  requiresClarification: z.boolean(),
  clarificationQuestion: z.string().optional(),
});
export type ClassificationResult = z.infer<typeof ClassificationResult>;

/**
 * Agent names for routing.
 */
export const AgentName = z.enum([
  'ExplainAgent',
  'NavigateAgent',
  'ActionAgent',
  'LocateAgent',
  'DataAgent',
  'TourAgent',
  'RouterAgent',
]);
export type AgentName = z.infer<typeof AgentName>;

/**
 * Mapping from intent to agent.
 */
export const INTENT_TO_AGENT: Record<IntentCategory, AgentName> = {
  explain: 'ExplainAgent',
  navigate: 'NavigateAgent',
  action: 'ActionAgent',
  locate: 'LocateAgent',
  data: 'DataAgent',
  tour: 'TourAgent',
  clarify: 'RouterAgent',
};
