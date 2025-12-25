/**
 * Specialist Agents
 *
 * Export all specialist agents for the Shiny AI Assistant.
 * Each agent handles a specific type of user intent.
 */

// ExplainAgent - Answers questions about dashboard elements
export {
  explainAgent,
  EXPLAIN_SYSTEM_PROMPT,
  EXPLANATION_EXAMPLES,
  formatExamplesForPrompt as formatExplainExamples,
} from './explain';

// NavigateAgent - Handles navigation around the dashboard
export {
  navigateAgent,
  NAVIGATE_SYSTEM_PROMPT,
  NAVIGATION_EXAMPLES,
  formatExamplesForPrompt as formatNavigateExamples,
  type GenerateWithToolsResult as NavigateGenerateWithToolsResult,
} from './navigate';

// LocateAgent - Finds and highlights UI elements
export {
  locateAgent,
  LOCATE_SYSTEM_PROMPT,
  LOCATE_EXAMPLES,
  formatExamplesForPrompt as formatLocateExamples,
  type GenerateWithToolsResult as LocateGenerateWithToolsResult,
} from './locate';

// ActionAgent - Executes dashboard actions (Level 2+)
export {
  actionAgent,
  ACTION_SYSTEM_PROMPT,
  ACTION_EXAMPLES,
  formatExamplesForPrompt as formatActionExamples,
  type GenerateWithToolsResult as ActionGenerateWithToolsResult,
} from './action';

// DataAgent - Queries and analyzes data (Level 3)
export {
  dataAgent,
  DATA_SYSTEM_PROMPT,
  DATA_EXAMPLES,
  formatExamplesForPrompt as formatDataExamples,
  type GenerateWithToolsResult as DataGenerateWithToolsResult,
} from './data';

// TourAgent - Generates guided dashboard tours
export {
  tourAgent,
  TOUR_SYSTEM_PROMPT,
  TOUR_EXAMPLES,
  formatExamplesForPrompt as formatTourExamples,
  type TourPlan,
  type TourStep,
  type TourAction,
} from './tour';

// Common type for all generateWithTools results
export type { GenerateWithToolsResult } from './navigate';

/**
 * All specialist agents as a collection for convenience.
 */
export const specialistAgents = {
  explain: 'ExplainAgent',
  navigate: 'NavigateAgent',
  locate: 'LocateAgent',
  action: 'ActionAgent',
  data: 'DataAgent',
  tour: 'TourAgent',
} as const;

export type SpecialistAgentType = keyof typeof specialistAgents;
