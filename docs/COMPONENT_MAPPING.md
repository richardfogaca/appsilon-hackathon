# Component Mapping & Agent Specifications

This document provides detailed specifications for each component in the Shiny AI Assistant architecture.

---

## Agent Hierarchy

```
                              ┌─────────────────┐
                              │  ROUTER AGENT   │
                              │     (Gate)      │
                              └────────┬────────┘
                                       │
           ┌───────────┬───────────┬───┴───┬───────────┬───────────┐
           ▼           ▼           ▼       ▼           ▼           ▼
      ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
      │ EXPLAIN │ │NAVIGATE │ │ ACTION  │ │ LOCATE  │ │  DATA   │ │  HELP   │
      │  Agent  │ │  Agent  │ │  Agent  │ │  Agent  │ │  Agent  │ │  Agent  │
      └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘ └────┬────┘
           │           │           │           │           │           │
           ▼           ▼           ▼           ▼           ▼           ▼
      Sub-agents  Sub-agents  Sub-agents  Sub-agents  Sub-agents  Sub-agents
```

---

## 1. Router Agent (Gate)

**Purpose:** First point of contact. Classifies user intent and routes to appropriate specialist.

### Input Context
```typescript
interface RouterInput {
  userMessage: string;
  conversationHistory: Message[];
  dashboardContext: {
    currentPage: string;
    visibleComponents: string[];
    activeFilters: Record<string, unknown>;
  };
}
```

### Classification Categories

| Intent | Trigger Examples | Target Agent |
|--------|-----------------|--------------|
| `explain` | "What does this show?", "Explain the chart", "What does X mean?" | Explain Agent |
| `navigate` | "Go to settings", "Take me to the sales page", "Open the report" | Navigate Agent |
| `action` | "Create a chart", "Change the filter", "Add a new widget" | Action Agent |
| `locate` | "Where is the date picker?", "Find the export button", "Show me the filters" | Locate Agent |
| `data` | "Why did sales drop?", "What's our top product?", "Compare Q1 vs Q2" | Data Agent |
| `help` | "What can you do?", "Help me", "How does this work?" | Help Agent |
| `clarify` | Ambiguous queries requiring more information | (Returns clarification request) |

### System Prompt (Draft)

```markdown
You are a routing agent for a dashboard AI assistant. Your job is to understand the user's intent and route them to the correct specialist agent.

## Classification Rules

1. **explain** - User wants to understand what something means or shows
   - Questions about visualizations: "What does this chart represent?"
   - Questions about metrics: "What is ARR?"
   - Questions about data meanings: "What do these colors mean?"

2. **navigate** - User wants to go somewhere in the dashboard
   - Direct navigation: "Go to the analytics page"
   - Indirect navigation: "I want to see regional data"
   - Tab/section navigation: "Show me the configuration"

3. **action** - User wants to create, modify, or delete something
   - Creation: "Create a new chart", "Add a filter"
   - Modification: "Change the date range", "Update the chart type"
   - Deletion: "Remove this widget", "Clear the filters"

4. **locate** - User wants to find something in the UI
   - Finding elements: "Where is the export button?"
   - Highlighting: "Show me where I can filter by region"
   - Discovery: "What options do I have for filtering?"

5. **data** - User wants insights or answers about the data
   - Analytical questions: "Why did revenue drop?"
   - Comparisons: "How does this month compare to last?"
   - Summaries: "What are the key trends?"

6. **help** - User wants to know what they can do
   - Capability questions: "What can you help me with?"
   - Feature discovery: "What are the main features?"
   - Guidance: "I'm new, where should I start?"

## Output Format

Return a JSON object:
{
  "intent": "<intent_type>",
  "confidence": <0.0-1.0>,
  "entities": {
    // Extracted relevant entities
  },
  "reasoning": "<brief explanation>"
}
```

---

## 2. Explain Agent

**Purpose:** Answers questions about dashboard elements, visualizations, and terminology.

### Sub-Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                        EXPLAIN AGENT                             │
├─────────────────┬──────────────────┬────────────────────────────┤
│ Chart Explainer │ Metric Explainer │ Component Explainer        │
└─────────────────┴──────────────────┴────────────────────────────┘
```

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `getChartMetadata` | Gets chart type, data sources, and configuration | `chartId: string` |
| `getChartData` | Retrieves underlying data for a chart | `chartId: string, limit?: number` |
| `getComponentDescription` | Gets human-readable description of a UI element | `componentId: string` |
| `getMetricDefinition` | Looks up metric definitions from glossary | `metricName: string` |
| `describeCurrentView` | Generates description of all visible elements | - |

### Knowledge Sources

- Dashboard manifest (if provided)
- Metric glossary / data dictionary
- Component metadata from bridge introspection
- Cached chart configurations

### Example Interactions

```
User: "What does the trend line show?"
Agent:
  1. Identifies chart in current view
  2. Calls getChartMetadata(chartId)
  3. Calls getChartData(chartId, limit=5) for sample
  4. Generates explanation

Response: "This line chart shows monthly revenue over the past 12 months.
The blue line represents actual revenue, and the dashed line shows the
target. Currently, you're tracking 8% above target."
```

---

## 3. Navigate Agent

**Purpose:** Helps users move between pages, tabs, and sections of the dashboard.

### Sub-Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                       NAVIGATE AGENT                             │
├──────────────────┬────────────────┬─────────────────────────────┤
│ Page Navigator   │ Tab Navigator  │ Section Navigator           │
└──────────────────┴────────────────┴─────────────────────────────┘
```

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `getNavigationTree` | Returns full navigation structure | - |
| `getCurrentLocation` | Gets current page/tab/section | - |
| `navigateTo` | Executes navigation to target | `path: string` |
| `searchNavigation` | Searches navigation by keyword | `query: string` |
| `getBreadcrumb` | Gets current navigation breadcrumb | - |

### Navigation Resolution Strategy

1. **Exact Match:** User says "Go to Settings" → Navigate to /settings
2. **Fuzzy Match:** User says "Take me to the sales stuff" → Search for "sales" in nav tree
3. **Contextual Match:** User says "Show me more details" → Navigate to detail view of current selection
4. **Clarification:** Multiple matches → Ask user to clarify

### Example Interactions

```
User: "I want to see regional performance"
Agent:
  1. Calls searchNavigation("regional performance")
  2. Finds matches: ["/analytics/regional", "/reports/regional-breakdown"]
  3. If single high-confidence match → navigateTo(path)
  4. If multiple → Ask for clarification

Response: "I found two sections related to regional performance:
1. Regional Analytics - Interactive charts and filters
2. Regional Reports - Downloadable summaries

Which would you like to visit?"
```

---

## 4. Action Agent

**Purpose:** Creates, modifies, and deletes dashboard elements based on user requests.

### Sub-Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                        ACTION AGENT                              │
├───────────────┬──────────────┬───────────────┬──────────────────┤
│ Chart Builder │ Filter Agent │ Layout Agent  │ Config Agent     │
└───────────────┴──────────────┴───────────────┴──────────────────┘
```

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `getAvailableActions` | Lists actions supported by dashboard | - |
| `validateAction` | Checks if action is possible | `action: ActionRequest` |
| `createChart` | Creates new visualization | `chartSpec: ChartSpec` |
| `updateChart` | Modifies existing chart | `chartId: string, changes: Partial<ChartSpec>` |
| `setFilter` | Applies filter value | `filterId: string, value: any` |
| `clearFilters` | Resets all or specific filters | `filterIds?: string[]` |
| `updateLayout` | Modifies dashboard layout | `layoutChange: LayoutChange` |

### Action Validation Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Parse      │ ──▶ │   Validate   │ ──▶ │   Confirm    │ ──▶ │   Execute    │
│   Request    │     │   Action     │     │   (if req)   │     │   Action     │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
                           │
                           ▼
                     ┌──────────────┐
                     │  Error/      │
                     │  Suggestion  │
                     └──────────────┘
```

### Chart Specification Schema

```typescript
interface ChartSpec {
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'heatmap' | 'table';
  title?: string;
  data: {
    source: string;           // Data source ID
    xField?: string;
    yField?: string;
    groupBy?: string;
    aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max';
    filters?: FilterSpec[];
  };
  options?: {
    colors?: string[];
    showLegend?: boolean;
    showLabels?: boolean;
  };
}
```

### Example Interactions

```
User: "Create a bar chart of revenue by region for last quarter"
Agent:
  1. Parses request: { type: 'bar', x: 'region', y: 'revenue', filter: 'last_quarter' }
  2. Calls getDataSchema() to validate fields exist
  3. Calls validateAction() to check permissions
  4. Calls createChart(chartSpec)

Response: "I've created a bar chart showing revenue by region for Q3 2024.
The chart is now visible in your dashboard. Would you like me to:
- Add it to a specific section?
- Customize the colors?
- Add additional breakdowns?"
```

---

## 5. Locate Agent

**Purpose:** Finds UI elements and highlights them for the user.

### Sub-Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                        LOCATE AGENT                              │
├───────────────────┬──────────────────┬──────────────────────────┤
│ Element Finder    │ Highlighter      │ Tour Guide               │
└───────────────────┴──────────────────┴──────────────────────────┘
```

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `searchComponents` | Searches UI elements by description | `query: string` |
| `highlightElement` | Adds visual highlight to element | `selector: string, style?: HighlightStyle` |
| `clearHighlights` | Removes all highlights | - |
| `scrollToElement` | Scrolls viewport to element | `selector: string` |
| `getElementLocation` | Returns position and page of element | `elementId: string` |
| `createTour` | Generates guided tour of elements | `elementIds: string[]` |

### Highlight Styles

```typescript
interface HighlightStyle {
  type: 'pulse' | 'outline' | 'spotlight' | 'arrow';
  color?: string;
  duration?: number;  // ms, 0 = persistent
  label?: string;     // Text to show near highlight
}
```

### Example Interactions

```
User: "Where can I change the date range?"
Agent:
  1. Calls searchComponents("date range")
  2. Finds: [{ id: 'date_filter', page: '/dashboard', selector: '#date-picker' }]
  3. Checks if on correct page
  4. If not on page → navigateTo('/dashboard')
  5. Calls highlightElement('#date-picker', { type: 'pulse', label: 'Date Range' })
  6. Calls scrollToElement('#date-picker')

Response: "The date range selector is in the filter panel at the top of the dashboard.
I've highlighted it for you (pulsing blue outline). You can:
- Click to open the date picker
- Choose preset ranges (Last 7 days, Last month, etc.)
- Set a custom date range"
```

---

## 6. Data Agent

**Purpose:** Answers analytical questions about the underlying data.

### Sub-Agents

```
┌─────────────────────────────────────────────────────────────────┐
│                         DATA AGENT                               │
├──────────────┬───────────────┬───────────────┬──────────────────┤
│ Query Agent  │ Trend Analyst │ Comparator    │ Summarizer       │
└──────────────┴───────────────┴───────────────┴──────────────────┘
```

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `getDataSchema` | Returns available fields and types | `dataSource?: string` |
| `queryData` | Executes data query | `query: DataQuery` |
| `comparePeriods` | Compares metrics across time periods | `metric: string, periods: Period[]` |
| `detectTrends` | Identifies trends and anomalies | `metric: string, config?: TrendConfig` |
| `generateSummary` | Creates natural language summary of data | `dataSource: string, focus?: string` |
| `getFilteredContext` | Gets current filter context | - |

### Data Query Interface

```typescript
interface DataQuery {
  source: string;
  select: string[];
  filters?: FilterCondition[];
  groupBy?: string[];
  orderBy?: OrderSpec[];
  limit?: number;
  aggregations?: AggregationSpec[];
}

interface FilterCondition {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains';
  value: unknown;
}
```

### Analysis Patterns

1. **Why Questions:** "Why did X change?"
   - Compare current vs previous period
   - Identify contributing factors
   - Suggest drill-down paths

2. **What Questions:** "What is our top X?"
   - Query with appropriate aggregation
   - Rank results
   - Provide context

3. **How Questions:** "How does X compare to Y?"
   - Retrieve both datasets
   - Calculate comparison metrics
   - Visualize differences

### Example Interactions

```
User: "Why did revenue drop in the West region last month?"
Agent:
  1. Calls getFilteredContext() to understand current view
  2. Calls queryData() for West region current vs previous month
  3. Calls queryData() for breakdown by product/channel
  4. Identifies key drivers

Response: "Revenue in the West region dropped 12% last month. Key factors:

1. **Product discontinuation** (-$45K): Widget Pro was sunset
2. **Seasonal slowdown** (-$23K): Typical Q1 pattern
3. **Large customer churn** (-$18K): Acme Corp switched vendors

The decline is slightly above seasonal norms. Would you like me to:
- Show a comparison chart?
- Drill into the customer churn?
- Check if this is trending across other regions?"
```

---

## 7. Help Agent

**Purpose:** Explains capabilities and guides users on how to use the assistant.

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `getCapabilities` | Lists all available capabilities | - |
| `getExamples` | Gets example queries for a capability | `capability: string` |
| `startOnboarding` | Begins guided onboarding flow | - |
| `getDashboardOverview` | Generates high-level dashboard description | - |

### Example Interactions

```
User: "What can you help me with?"
Agent:
  1. Calls getCapabilities()
  2. Calls getDashboardOverview()

Response: "I can help you with this Sales Analytics Dashboard in several ways:

**📊 Understand Data**
- Explain what charts and metrics mean
- Answer questions about sales trends
- Compare performance across regions/products

**🧭 Navigate**
- Find pages and features
- Go to specific sections
- Highlight elements you're looking for

**⚡ Take Actions**
- Create new visualizations
- Apply filters
- Modify existing charts

**🔍 Example Questions:**
- 'What does the ARR chart show?'
- 'Why did sales drop in Q3?'
- 'Create a pie chart of revenue by product'
- 'Where is the export button?'

What would you like to explore?"
```

---

## Tool Implementation Patterns

### Tool Definition (Mastra)

```typescript
import { createTool } from '@mastra/core';
import { z } from 'zod';

export const highlightElement = createTool({
  id: 'highlight-element',
  description: 'Highlights a UI element to draw user attention',
  inputSchema: z.object({
    selector: z.string().describe('CSS selector for the element'),
    style: z.enum(['pulse', 'outline', 'spotlight', 'arrow']).optional(),
    duration: z.number().optional().describe('Duration in ms, 0 for persistent'),
    label: z.string().optional().describe('Label to show near the highlight'),
  }),
  outputSchema: z.object({
    success: z.boolean(),
    message: z.string(),
  }),
  execute: async ({ context, data }) => {
    const bridge = context.get('dashboardBridge');
    await bridge.highlightElement(data.selector, {
      type: data.style ?? 'pulse',
      duration: data.duration ?? 3000,
      label: data.label,
    });
    return {
      success: true,
      message: `Highlighted element: ${data.selector}`,
    };
  },
});
```

### Tool Registration

```typescript
import { Agent } from '@mastra/core';
import { highlightElement, scrollToElement, searchComponents } from './tools';

export const locateAgent = new Agent({
  name: 'locate',
  instructions: LOCATE_AGENT_PROMPT,
  model: openai('gpt-4o'),
  tools: {
    highlightElement,
    scrollToElement,
    searchComponents,
  },
});
```

---

## Cross-Cutting Concerns

### Context Sharing

All agents have access to:
```typescript
interface SharedContext {
  // Current dashboard state
  currentPage: string;
  visibleComponents: ComponentDescriptor[];
  activeFilters: FilterState[];

  // Conversation context
  conversationHistory: Message[];
  userPreferences: Record<string, unknown>;

  // Dashboard bridge instance
  bridge: DashboardBridge;

  // Cached data
  cachedSchemas: Map<string, DataSchema>;
  cachedNavTree: NavigationNode[];
}
```

### Error Handling

```typescript
interface AgentError {
  type: 'not_found' | 'permission_denied' | 'invalid_request' | 'system_error';
  message: string;
  suggestions?: string[];
  fallbackAction?: () => Promise<void>;
}
```

### Logging & Telemetry

```typescript
interface AgentTelemetry {
  agentId: string;
  action: string;
  duration: number;
  success: boolean;
  metadata: Record<string, unknown>;
}
```

---

## Mastra Workflow Definitions

This section details how agents are orchestrated using Mastra workflows.

### Router → Specialist Handoff

```typescript
// workflows/chat-workflow.ts

import { Workflow, Step } from '@mastra/core';
import { routerAgent } from '../agents/router';
import { explainAgent } from '../agents/explain';
import { navigateAgent } from '../agents/navigate';
import { actionAgent } from '../agents/action';
import { locateAgent } from '../agents/locate';
import { dataAgent } from '../agents/data';
import { helpAgent } from '../agents/help';

/**
 * Main chat workflow that routes messages to specialist agents
 */
export const chatWorkflow = new Workflow({
  name: 'chat-workflow',
  description: 'Routes user messages to appropriate specialist agents',
});

// Step 1: Classify intent
const classifyIntent = new Step({
  id: 'classify-intent',
  description: 'Classifies user intent using router agent',
  execute: async ({ context }) => {
    const { userMessage, dashboardContext, conversationHistory } = context.getInput();

    const result = await routerAgent.generate({
      messages: [
        {
          role: 'system',
          content: buildRouterSystemPrompt(dashboardContext)
        },
        ...conversationHistory,
        { role: 'user', content: userMessage }
      ]
    });

    // Parse classification result
    const classification = parseClassification(result.text);

    return {
      intent: classification.intent,
      confidence: classification.confidence,
      entities: classification.entities,
      originalMessage: userMessage
    };
  }
});

// Step 2: Route to specialist
const routeToSpecialist = new Step({
  id: 'route-to-specialist',
  description: 'Routes to appropriate specialist agent based on intent',
  execute: async ({ context }) => {
    const { intent, confidence, entities, originalMessage } = context.getPreviousStepResult('classify-intent');
    const { dashboardContext, conversationHistory } = context.getInput();

    // Low confidence → ask for clarification
    if (confidence < 0.7) {
      return {
        type: 'clarification',
        message: generateClarificationRequest(intent, entities)
      };
    }

    // Select specialist agent
    const specialist = selectSpecialist(intent);

    // Build specialist context
    const specialistContext = {
      intent,
      entities,
      dashboardContext,
      previousMessages: conversationHistory.slice(-5) // Last 5 messages for context
    };

    // Execute specialist
    const result = await specialist.generate({
      messages: [
        {
          role: 'system',
          content: buildSpecialistPrompt(specialist.name, specialistContext)
        },
        { role: 'user', content: originalMessage }
      ]
    });

    return {
      type: 'response',
      agentId: specialist.name,
      result: result.text,
      toolCalls: result.toolCalls || []
    };
  }
});

// Register steps
chatWorkflow.step(classifyIntent).then(routeToSpecialist).commit();

/**
 * Selects the appropriate specialist agent based on intent
 */
function selectSpecialist(intent: string) {
  const specialists: Record<string, Agent> = {
    explain: explainAgent,
    navigate: navigateAgent,
    action: actionAgent,
    locate: locateAgent,
    data: dataAgent,
    help: helpAgent
  };

  return specialists[intent] || helpAgent;
}

/**
 * Builds the router system prompt with dashboard context
 */
function buildRouterSystemPrompt(dashboardContext: DashboardContext): string {
  return `You are a routing agent for a dashboard AI assistant.

Current Dashboard State:
- Page: ${dashboardContext.currentPage}
- Visible Components: ${dashboardContext.visibleComponents.map(c => c.label || c.id).join(', ')}
- Active Filters: ${JSON.stringify(dashboardContext.activeFilters)}

Classify the user's intent into one of: explain, navigate, action, locate, data, help

Return JSON: { "intent": "...", "confidence": 0.0-1.0, "entities": {...}, "reasoning": "..." }`;
}
```

### Context Passing Pattern

```typescript
// context/workflow-context.ts

import { WorkflowContext } from '@mastra/core';

/**
 * Extended workflow context with dashboard-specific data
 */
interface DashboardWorkflowContext extends WorkflowContext {
  // Input from widget
  input: {
    userMessage: string;
    sessionId: string;
    dashboardContext: DashboardContext;
    conversationHistory: Message[];
  };

  // Shared state across workflow
  shared: {
    bridge: DashboardBridge;
    capabilityLevel: CapabilityLevel;
    cachedComponents: ComponentDescriptor[];
    cachedNavigation: NavigationNode[];
  };

  // Results from previous steps
  stepResults: Map<string, StepResult>;
}

/**
 * Creates workflow context from chat request
 */
export function createWorkflowContext(
  request: ChatRequest,
  bridge: DashboardBridge
): DashboardWorkflowContext {
  return {
    input: {
      userMessage: request.messages[request.messages.length - 1].content,
      sessionId: request.sessionId || generateSessionId(),
      dashboardContext: request.dashboardContext,
      conversationHistory: request.messages.slice(0, -1)
    },
    shared: {
      bridge,
      capabilityLevel: bridge.getCapabilityLevel(),
      cachedComponents: [],
      cachedNavigation: []
    },
    stepResults: new Map()
  };
}

/**
 * Middleware to refresh context before each step
 */
export const contextRefreshMiddleware = async (ctx: DashboardWorkflowContext) => {
  // Refresh component cache if stale (> 30 seconds)
  const lastRefresh = ctx.shared.lastComponentRefresh || 0;
  if (Date.now() - lastRefresh > 30000) {
    ctx.shared.cachedComponents = await ctx.shared.bridge.getComponents();
    ctx.shared.cachedNavigation = await ctx.shared.bridge.getNavigationStructure();
    ctx.shared.lastComponentRefresh = Date.now();
  }
};
```

### Multi-Step Agent Chains

Some operations require multiple agents working in sequence:

```typescript
// workflows/multi-step-chains.ts

/**
 * Locate + Navigate + Highlight chain
 * Used when element is on a different page
 */
export const locateAndNavigateChain = new Workflow({
  name: 'locate-and-navigate',
  description: 'Finds element, navigates if needed, then highlights'
});

const findElement = new Step({
  id: 'find-element',
  execute: async ({ context }) => {
    const { query } = context.getInput();
    const bridge = context.shared.bridge;

    // Search across all pages
    const matches = await bridge.searchComponents(query);

    if (matches.length === 0) {
      return { found: false, message: `Could not find "${query}"` };
    }

    const bestMatch = matches[0];
    const currentPage = bridge.getCurrentPath();

    return {
      found: true,
      component: bestMatch.component,
      needsNavigation: bestMatch.component.page !== currentPage,
      targetPage: bestMatch.component.page
    };
  }
});

const navigateIfNeeded = new Step({
  id: 'navigate-if-needed',
  execute: async ({ context }) => {
    const findResult = context.getPreviousStepResult('find-element');

    if (!findResult.found) {
      return { navigated: false };
    }

    if (!findResult.needsNavigation) {
      return { navigated: false, alreadyOnPage: true };
    }

    const bridge = context.shared.bridge;
    const result = await bridge.navigateTo(findResult.targetPage);

    // Wait for page transition
    await sleep(500);

    return { navigated: true, newPage: result.newPath };
  }
});

const highlightTarget = new Step({
  id: 'highlight-target',
  execute: async ({ context }) => {
    const findResult = context.getPreviousStepResult('find-element');

    if (!findResult.found) {
      return { highlighted: false };
    }

    const bridge = context.shared.bridge;

    // Scroll to element first
    await bridge.scrollToElement(findResult.component.selector);

    // Apply highlight
    await bridge.highlightElement(findResult.component.selector, {
      type: 'pulse',
      duration: 5000,
      label: findResult.component.label
    });

    return {
      highlighted: true,
      selector: findResult.component.selector,
      label: findResult.component.label
    };
  }
});

locateAndNavigateChain
  .step(findElement)
  .then(navigateIfNeeded)
  .then(highlightTarget)
  .commit();

/**
 * Action validation + confirmation + execution chain
 */
export const actionExecutionChain = new Workflow({
  name: 'action-execution',
  description: 'Validates, confirms, and executes dashboard actions'
});

const validateAction = new Step({
  id: 'validate-action',
  execute: async ({ context }) => {
    const { action } = context.getInput();
    const bridge = context.shared.bridge;

    // Check capability level
    if (!bridge.supportsActions()) {
      return {
        valid: false,
        reason: 'Actions not supported at current capability level'
      };
    }

    // Validate action
    const validation = await bridge.validateAction(action);

    return {
      valid: validation.valid,
      errors: validation.errors,
      warnings: validation.warnings,
      action
    };
  }
});

const requestConfirmation = new Step({
  id: 'request-confirmation',
  execute: async ({ context }) => {
    const validation = context.getPreviousStepResult('validate-action');

    if (!validation.valid) {
      return { confirmed: false, reason: validation.errors };
    }

    const { action } = validation;

    // Check if action requires confirmation
    const availableActions = await context.shared.bridge.getAvailableActions();
    const actionDef = availableActions.find(a => a.id === action.type);

    if (actionDef?.requiresConfirmation) {
      return {
        needsConfirmation: true,
        confirmationMessage: `Are you sure you want to ${actionDef.description}?`
      };
    }

    return { confirmed: true, needsConfirmation: false };
  }
});

const executeAction = new Step({
  id: 'execute-action',
  execute: async ({ context }) => {
    const confirmation = context.getPreviousStepResult('request-confirmation');

    if (confirmation.needsConfirmation && !confirmation.userConfirmed) {
      return { executed: false, reason: 'Awaiting user confirmation' };
    }

    const validation = context.getPreviousStepResult('validate-action');
    const bridge = context.shared.bridge;

    try {
      const result = await bridge.executeAction(validation.action);
      return {
        executed: true,
        success: result.success,
        message: result.message,
        createdId: result.createdId
      };
    } catch (error) {
      return {
        executed: true,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
});

actionExecutionChain
  .step(validateAction)
  .then(requestConfirmation)
  .then(executeAction)
  .commit();
```

### Parallel Agent Execution

For operations that can run in parallel:

```typescript
// workflows/parallel-execution.ts

import { Workflow, Step, parallel } from '@mastra/core';

/**
 * Parallel context gathering for complex queries
 */
export const gatherContextWorkflow = new Workflow({
  name: 'gather-context',
  description: 'Gathers context from multiple sources in parallel'
});

const gatherDashboardState = new Step({
  id: 'gather-dashboard-state',
  execute: async ({ context }) => {
    const bridge = context.shared.bridge;
    return bridge.introspect();
  }
});

const gatherComponents = new Step({
  id: 'gather-components',
  execute: async ({ context }) => {
    const bridge = context.shared.bridge;
    return bridge.getComponents();
  }
});

const gatherNavigation = new Step({
  id: 'gather-navigation',
  execute: async ({ context }) => {
    const bridge = context.shared.bridge;
    return bridge.getNavigationStructure();
  }
});

const gatherDataSchema = new Step({
  id: 'gather-data-schema',
  execute: async ({ context }) => {
    const bridge = context.shared.bridge;
    if (bridge.supportsDataQueries()) {
      return bridge.getDataSchema();
    }
    return null;
  }
});

// Execute all context gathering in parallel
gatherContextWorkflow
  .step(
    parallel(
      gatherDashboardState,
      gatherComponents,
      gatherNavigation,
      gatherDataSchema
    )
  )
  .commit();
```

### Tool Result Streaming

```typescript
// streaming/tool-streaming.ts

import { StreamingTextResponse } from 'ai';

/**
 * Streams agent responses with tool calls back to widget
 */
export async function streamAgentResponse(
  workflow: Workflow,
  context: DashboardWorkflowContext,
  responseStream: TransformStream
): Promise<void> {
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  // Helper to write SSE event
  const writeEvent = async (event: StreamEvent) => {
    await writer.write(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
  };

  try {
    // Execute workflow with streaming callbacks
    await workflow.execute({
      context,
      callbacks: {
        // Stream text deltas as they're generated
        onTextDelta: async (delta: string) => {
          await writeEvent({
            type: 'text-delta',
            textDelta: delta
          });
        },

        // Stream tool calls for client-side execution
        onToolCall: async (toolCall: ToolCall) => {
          await writeEvent({
            type: 'tool-call',
            toolCallId: toolCall.id,
            toolName: toolCall.name,
            args: toolCall.args
          });
        },

        // Stream tool results
        onToolResult: async (toolResult: ToolResult) => {
          await writeEvent({
            type: 'tool-result',
            toolCallId: toolResult.toolCallId,
            result: toolResult.result
          });
        },

        // Handle step transitions
        onStepComplete: async (stepId: string, result: unknown) => {
          await writeEvent({
            type: 'step-complete',
            stepId,
            metadata: { hasResult: result != null }
          });
        }
      }
    });

    // Send finish event
    await writeEvent({
      type: 'finish',
      finishReason: 'stop'
    });

  } catch (error) {
    // Send error event
    await writeEvent({
      type: 'error',
      error: {
        message: error instanceof Error ? error.message : 'Unknown error',
        code: 'WORKFLOW_ERROR'
      }
    });
  } finally {
    await writer.close();
  }
}

/**
 * API route handler using streaming
 */
export async function POST(request: Request) {
  const body = await request.json() as ChatRequest;

  // Create workflow context
  const bridge = await getBridgeFromSession(body.sessionId);
  const context = createWorkflowContext(body, bridge);

  // Create transform stream for response
  const { readable, writable } = new TransformStream();

  // Start streaming in background
  streamAgentResponse(chatWorkflow, context, { writable });

  // Return streaming response
  return new Response(readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  });
}
```

### Agent Handoff with Memory

```typescript
// memory/conversation-memory.ts

import { ConversationMemory } from '@mastra/core';

/**
 * Custom memory that preserves context across agent handoffs
 */
export class DashboardConversationMemory extends ConversationMemory {
  private dashboardSnapshots: Map<number, DashboardState> = new Map();

  /**
   * Stores dashboard state with each message
   */
  async addMessage(message: Message, dashboardState: DashboardState): Promise<void> {
    await super.addMessage(message);

    // Store dashboard snapshot
    this.dashboardSnapshots.set(this.messages.length - 1, dashboardState);
  }

  /**
   * Gets messages with dashboard context for agent
   */
  async getMessagesForAgent(agentType: string): Promise<MessageWithContext[]> {
    const messages = await this.getMessages();

    return messages.map((msg, idx) => ({
      ...msg,
      dashboardContext: this.dashboardSnapshots.get(idx) || null,
      // Add metadata about which agent handled this
      metadata: {
        ...msg.metadata,
        handledBy: msg.metadata?.agentType
      }
    }));
  }

  /**
   * Summarizes conversation for long contexts
   */
  async summarizeIfNeeded(maxTokens: number = 4000): Promise<void> {
    const currentTokens = await this.estimateTokens();

    if (currentTokens > maxTokens) {
      // Keep last 10 messages, summarize the rest
      const toSummarize = this.messages.slice(0, -10);
      const toKeep = this.messages.slice(-10);

      const summary = await this.generateSummary(toSummarize);

      this.messages = [
        { role: 'system', content: `Previous conversation summary: ${summary}` },
        ...toKeep
      ];
    }
  }
}

/**
 * Memory-aware workflow execution
 */
export const memoryAwareChatWorkflow = new Workflow({
  name: 'memory-aware-chat',
  description: 'Chat workflow with conversation memory'
});

const loadMemory = new Step({
  id: 'load-memory',
  execute: async ({ context }) => {
    const { sessionId } = context.getInput();
    const memory = await DashboardConversationMemory.load(sessionId);

    // Summarize if needed
    await memory.summarizeIfNeeded();

    context.shared.memory = memory;
    return { messagesLoaded: memory.messages.length };
  }
});

const executeWithMemory = new Step({
  id: 'execute-with-memory',
  execute: async ({ context }) => {
    const memory = context.shared.memory;
    const { userMessage, dashboardContext } = context.getInput();

    // Add user message to memory
    await memory.addMessage(
      { role: 'user', content: userMessage },
      dashboardContext
    );

    // Execute main chat workflow with memory context
    const result = await chatWorkflow.execute({
      ...context,
      input: {
        ...context.input,
        conversationHistory: await memory.getMessagesForAgent('router')
      }
    });

    // Add assistant response to memory
    await memory.addMessage(
      { role: 'assistant', content: result.response, metadata: { agentType: result.agentId } },
      await context.shared.bridge.introspect()
    );

    // Save memory
    await memory.save();

    return result;
  }
});

memoryAwareChatWorkflow
  .step(loadMemory)
  .then(executeWithMemory)
  .commit();
```

### Error Recovery in Workflows

```typescript
// workflows/error-recovery.ts

import { Workflow, Step, retry, fallback } from '@mastra/core';

/**
 * Workflow with error recovery and fallbacks
 */
export const resilientChatWorkflow = new Workflow({
  name: 'resilient-chat',
  description: 'Chat workflow with error recovery'
});

const classifyWithRetry = new Step({
  id: 'classify-with-retry',
  execute: async ({ context }) => {
    // Wrap in retry for transient failures
    return retry(
      async () => {
        const result = await routerAgent.generate({
          messages: context.input.messages
        });
        return parseClassification(result.text);
      },
      {
        maxAttempts: 3,
        delay: 1000,
        backoff: 'exponential'
      }
    );
  }
});

const executeWithFallback = new Step({
  id: 'execute-with-fallback',
  execute: async ({ context }) => {
    const classification = context.getPreviousStepResult('classify-with-retry');

    // Primary: Execute specialist agent
    // Fallback: Use help agent with error context
    return fallback(
      async () => {
        const specialist = selectSpecialist(classification.intent);
        return specialist.generate({ messages: context.input.messages });
      },
      async (error) => {
        console.error('Specialist failed, using fallback:', error);

        // Fallback to help agent with graceful error message
        return helpAgent.generate({
          messages: [
            {
              role: 'system',
              content: `An error occurred while processing the user's request.
              Error: ${error.message}
              Provide a helpful response that acknowledges the issue and offers alternatives.`
            },
            ...context.input.messages
          ]
        });
      }
    );
  }
});

resilientChatWorkflow
  .step(classifyWithRetry)
  .then(executeWithFallback)
  .commit();
```

---

## Next Steps

See the following documents for implementation details:
- `INTEGRATION_GUIDE.md` - How to integrate with Shiny dashboards
- `API_REFERENCE.md` - Complete API documentation
- `TESTING_GUIDE.md` - Testing strategies and patterns
