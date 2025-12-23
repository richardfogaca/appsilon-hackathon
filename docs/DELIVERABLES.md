# Shiny AI Assistant - Deliverables

This document outlines all components required for the Shiny AI Assistant, their dependencies, and acceptance criteria for the finished state.

---

## Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DELIVERABLES MAP                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────────┐  │
│  │   Widget     │───▶│   Backend    │───▶│      Agents          │  │
│  │  (React)     │    │  (Next.js)   │    │     (Mastra)         │  │
│  └──────────────┘    └──────────────┘    └──────────────────────┘  │
│         │                   │                      │                │
│         │                   │                      │                │
│         ▼                   ▼                      ▼                │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    Bridge Protocol                            │  │
│  │              (Platform Abstraction Layer)                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              │                                      │
│                              ▼                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                   R Shiny Adapter                             │  │
│  │                  (JavaScript + R Package)                     │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Deliverable Summary

| # | Component | Priority | Effort | Dependencies |
|---|-----------|----------|--------|--------------|
| 1 | Bridge Protocol Core | P0 | Medium | None |
| 2 | Dashboard Manifest | P0 | Small | Bridge Protocol |
| 3 | R Shiny Adapter | P0 | Medium | Bridge Protocol, Manifest |
| 4 | Agent Tools | P0 | Medium | Bridge Protocol |
| 5 | Router Agent | P0 | Small | Agent Tools |
| 6 | Specialist Agents (5) | P0 | Large | Router Agent, Tools |
| 7 | Backend API | P0 | Medium | Agents |
| 8 | Chat Widget | P0 | Medium | Backend API, Bridge |
| 9 | R Package | P1 | Small | Widget, Adapter, Manifest |
| 10 | Example Dashboard | P1 | Small | All above |
| 11 | Test Suite | P1 | Medium | All above |

---

## 1. Bridge Protocol Core

**Package:** `packages/bridge`

The platform-agnostic abstraction layer that defines how the AI interacts with any dashboard.

### Files to Create

```
packages/bridge/
├── src/
│   ├── protocol/
│   │   ├── types.ts              # Core type definitions
│   │   └── interface.ts          # DashboardBridge interface
│   ├── utils/
│   │   ├── highlight.ts          # Highlight overlay utilities
│   │   ├── scroll.ts             # Scroll utilities
│   │   └── dom.ts                # DOM query helpers
│   └── index.ts                  # Public exports
├── package.json
└── tsconfig.json
```

### Expected Finished State

```typescript
// Core interface that all adapters implement
interface DashboardBridge {
  // Introspection - discover dashboard structure
  introspect(): Promise<DashboardState>;
  getComponents(): Promise<ComponentDescriptor[]>;
  getNavigationStructure(): Promise<NavigationNode[]>;
  getCurrentContext(): Promise<DashboardContext>;

  // Navigation - move around the dashboard
  navigateTo(path: string): Promise<void>;
  getCurrentPath(): string;

  // UI Manipulation - visual feedback
  highlightElement(selector: string, options?: HighlightOptions): Promise<void>;
  clearHighlights(): Promise<void>;
  scrollToElement(selector: string): Promise<void>;

  // Actions - modify dashboard (Level 2+)
  executeAction(action: DashboardAction): Promise<ActionResult>;
  getAvailableActions(): Promise<ActionDescriptor[]>;

  // Data Access - query underlying data (Level 3)
  queryData(query: DataQuery): Promise<DataResult>;
  getDataSchema(): Promise<DataSchema>;

  // Events - real-time updates
  subscribe(event: BridgeEvent, callback: EventCallback): Unsubscribe;
}
```

### Acceptance Criteria

- [ ] All TypeScript types compile without errors
- [ ] DashboardBridge interface is fully defined
- [ ] Highlight utilities create visible overlays (pulse, glow, border styles)
- [ ] Scroll utilities handle edge cases (element not visible, nested scrolling)
- [ ] DOM helpers work with Shiny's dynamic element structure
- [ ] Event subscription system supports multiple listeners
- [ ] Package exports clean public API

---

## 2. Dashboard Manifest

**Package:** `packages/bridge` (manifest module)

The manifest system provides rich semantic metadata about dashboards, enabling Level 1+ capabilities beyond auto-discovery.

### Files to Create

```
packages/bridge/
├── src/
│   ├── manifest/
│   │   ├── types.ts              # Manifest type definitions
│   │   ├── loader.ts             # YAML/JSON loading and validation
│   │   ├── merger.ts             # Merge auto-discovered + manifest data
│   │   ├── validator.ts          # Schema validation with helpful errors
│   │   └── index.ts              # Manifest exports
│   └── index.ts                  # Updated to export manifest types
```

### Expected Finished State

```typescript
// Manifest Types
interface DashboardManifest {
  name: string;
  version: string;
  description: string;
  author?: string;
  lastUpdated?: string;
  capabilityLevel?: CapabilityLevel;

  // AI-specific metadata
  aiInstructions?: string;
  glossary?: GlossaryEntry[];

  // Structure overrides
  navigation?: ManifestNavigationNode[];
  pages?: ManifestPage[];
  dataSources?: ManifestDataSource[];
  actions?: ManifestAction[];
  componentGroups?: ComponentGroup[];
}

interface GlossaryEntry {
  term: string;
  definition: string;
  synonyms?: string[];
  relatedTerms?: string[];
}

interface ManifestComponent {
  id: string;
  label: string;
  description?: string;
  type?: ComponentType;
  dataBinding?: {
    source: string;
    fields: string[];
  };
}

// Manifest Loader
async function loadManifest(
  source: string | URL | object,
  options?: ManifestLoadOptions
): Promise<DashboardManifest>;

// Component Merger
function mergeWithManifest(
  discovered: ComponentDescriptor[],
  manifest: DashboardManifest
): ComponentDescriptor[];

// Validation
function validateManifest(
  manifest: unknown
): ValidationResult<DashboardManifest>;
```

### Manifest Example

```yaml
name: "Sales Analytics Dashboard"
version: "1.0.0"
description: "Enterprise sales performance tracking and forecasting"
author: "Analytics Team"
capabilityLevel: "level-2"

aiInstructions: |
  This dashboard tracks B2B SaaS sales metrics.
  Revenue figures are in USD thousands unless specified.
  When users ask about "performance", default to revenue metrics.

glossary:
  - term: "ARR"
    definition: "Annual Recurring Revenue - total yearly subscription value"
    synonyms: ["annual revenue", "yearly recurring"]
  - term: "MRR"
    definition: "Monthly Recurring Revenue - ARR divided by 12"
  - term: "Churn Rate"
    definition: "Percentage of customers who cancel subscriptions"

navigation:
  - id: "overview"
    label: "Executive Overview"
    path: "/overview"
    description: "High-level KPIs and trends"
  - id: "regional"
    label: "Regional Analysis"
    path: "/regional"
    description: "Performance breakdown by geography"

pages:
  - id: "overview"
    title: "Executive Overview"
    description: "Key metrics for leadership review"
    components:
      - id: "revenue_chart"
        label: "Revenue Trend"
        description: "Monthly ARR over the past 12 months"
        dataBinding:
          source: "sales_data"
          fields: ["date", "arr"]

dataSources:
  - id: "sales_data"
    name: "Sales Transactions"
    description: "All closed deals with customer and product details"
    fields:
      - name: "date"
        type: "date"
        description: "Transaction close date"
      - name: "arr"
        type: "number"
        description: "Annual contract value in USD"
        aggregatable: true

actions:
  - id: "set_date_range"
    name: "Set Date Range"
    description: "Filter all charts to a specific date range"
    category: "update"
    parameters:
      - name: "start_date"
        type: "string"
        required: true
      - name: "end_date"
        type: "string"
        required: true

componentGroups:
  - id: "filters"
    label: "Global Filters"
    description: "Filters that affect all visualizations"
    componentIds: ["date_filter", "region_filter", "product_filter"]
```

### Acceptance Criteria

- [ ] TypeScript types for complete manifest schema
- [ ] YAML and JSON manifest loading with error handling
- [ ] Schema validation with helpful error messages
- [ ] Merge function combines auto-discovered components with manifest metadata
- [ ] Glossary lookup by term and synonyms
- [ ] Navigation structure from manifest
- [ ] Data source schema from manifest
- [ ] Action definitions from manifest
- [ ] Unit tests for loader, merger, and validator
- [ ] Example manifest file in documentation

---

## 3. R Shiny Adapter

**Package:** `packages/bridge` (sub-module)

JavaScript adapter that implements DashboardBridge for R Shiny dashboards.

### Files to Create

```
packages/bridge/
├── src/
│   ├── adapters/
│   │   ├── shiny.ts              # R Shiny adapter implementation
│   │   ├── factory.ts            # Auto-detect and create adapter
│   │   └── index.ts              # Adapter exports
│   └── shiny/
│       ├── bindings.ts           # Shiny input/output binding discovery
│       ├── navigation.ts         # Tab/navlist detection
│       ├── components.ts         # Component type classification
│       └── messaging.ts          # Shiny.setInputValue/addCustomMessageHandler
```

### Expected Finished State

```typescript
class ShinyAdapter implements DashboardBridge {
  // Auto-discovers all Shiny inputs, outputs, and UI components
  async getComponents(): Promise<ComponentDescriptor[]> {
    // Returns array like:
    // [
    //   { id: "sales_chart", type: "chart", subtype: "plotly", selector: "#sales_chart" },
    //   { id: "date_filter", type: "filter", subtype: "daterange", selector: "#date_filter" },
    //   { id: "data_table", type: "table", subtype: "DT", selector: "#data_table" }
    // ]
  }

  // Detects tabsetPanel, navlistPanel, navbarPage structure
  async getNavigationStructure(): Promise<NavigationNode[]> {
    // Returns tree like:
    // [
    //   { id: "overview", label: "Overview", path: "/overview", children: [] },
    //   { id: "regional", label: "Regional", path: "/regional", children: [...] }
    // ]
  }

  // Programmatically switches tabs
  async navigateTo(path: string): Promise<void> {
    // Uses Shiny.setInputValue to trigger tab change
  }

  // Executes actions via R backend
  async executeAction(action: DashboardAction): Promise<ActionResult> {
    // Sends action to R via __ai_assistant_action__ input
    // Waits for result via __ai_assistant_result__ message handler
  }
}
```

### Acceptance Criteria

- [ ] Discovers all `shiny::*Input` components
- [ ] Discovers all `shiny::*Output` components (plotOutput, DTOutput, etc.)
- [ ] Classifies chart types (plotly, ggplot2, echarts4r, highcharter)
- [ ] Detects navigation structure (tabs, navlist, navbar)
- [ ] Can programmatically switch tabs without page reload
- [ ] Two-way communication with R backend via custom message handlers
- [ ] Handles dynamic UI (renderUI, insertUI, removeUI)
- [ ] Works with bslib, shinydashboard, shiny.fluent layouts

---

## 4. Agent Tools

**Package:** `packages/agents`

Mastra tools that agents use to interact with the dashboard via the Bridge.

### Files to Create

```
packages/agents/
├── src/
│   ├── tools/
│   │   ├── introspection.ts      # getComponents, getContext, getSchema
│   │   ├── navigation.ts         # navigateTo, getCurrentPath, getNavTree
│   │   ├── location.ts           # searchComponents, highlightElement, scrollTo
│   │   ├── action.ts             # executeAction, getAvailableActions
│   │   ├── data.ts               # queryData, explainTrend
│   │   └── index.ts              # Tool exports
│   └── types/
│       └── tool-results.ts       # Tool result types
```

### Expected Finished State

```typescript
// Example: searchComponents tool
export const searchComponentsTool = createTool({
  id: 'searchComponents',
  description: 'Search for UI components by name, type, or description',
  parameters: z.object({
    query: z.string().describe('Search query (e.g., "date filter", "revenue chart")'),
    type: z.enum(['chart', 'filter', 'table', 'input', 'any']).optional(),
    limit: z.number().default(5),
  }),
  execute: async ({ query, type, limit }, { bridge }) => {
    const components = await bridge.getComponents();
    const matches = fuzzySearch(components, query, { type, limit });
    return {
      found: matches.length,
      components: matches.map(c => ({
        id: c.id,
        type: c.type,
        label: c.label,
        selector: c.selector,
      })),
    };
  },
});

// Example: highlightElement tool
export const highlightElementTool = createTool({
  id: 'highlightElement',
  description: 'Highlight a UI element to draw user attention',
  parameters: z.object({
    selector: z.string().describe('CSS selector of element to highlight'),
    style: z.enum(['pulse', 'glow', 'border']).default('pulse'),
    duration: z.number().default(5000).describe('How long to show highlight (ms)'),
  }),
  execute: async ({ selector, style, duration }, { bridge }) => {
    await bridge.highlightElement(selector, { style, duration });
    await bridge.scrollToElement(selector);
    return { success: true, selector, message: `Highlighted ${selector}` };
  },
});
```

### Tool Inventory

| Tool | Agent(s) | Description |
|------|----------|-------------|
| `getComponents` | All | List available UI components |
| `getCurrentContext` | All | Get current page, filters, selection |
| `getNavigationTree` | Navigate | Get full navigation structure |
| `navigateTo` | Navigate | Switch to a page/tab |
| `getCurrentPath` | Navigate, Locate | Get current location |
| `searchComponents` | Locate | Fuzzy search for components |
| `highlightElement` | Locate | Highlight and scroll to element |
| `clearHighlights` | Locate | Remove all highlights |
| `getAvailableActions` | Action | List possible actions |
| `executeAction` | Action | Execute a dashboard action |
| `getDataSchema` | Data, Action | Get available data fields |
| `queryData` | Data | Query underlying data |

### Acceptance Criteria

- [ ] All tools have clear descriptions for LLM understanding
- [ ] All tools have proper Zod parameter schemas
- [ ] Tools return structured results (not just strings)
- [ ] Tools handle errors gracefully with user-friendly messages
- [ ] Tools are stateless (all state via bridge)
- [ ] Fuzzy search handles typos and partial matches
- [ ] Tools work with streaming responses

---

## 5. Router Agent

**Package:** `packages/agents`

The entry point agent that classifies user intent and routes to specialists.

### Files to Create

```
packages/agents/
├── src/
│   ├── router/
│   │   ├── index.ts              # Router agent definition
│   │   ├── prompts.ts            # System prompts
│   │   └── intent.ts             # Intent classification types
```

### Expected Finished State

```typescript
export const routerAgent = new Agent({
  name: 'router',
  instructions: `You are a routing agent for a dashboard AI assistant.

    Analyze the user's message and determine their intent:
    - explain: Questions about what things mean or show
    - navigate: Requests to go somewhere in the dashboard
    - action: Requests to create, modify, or delete elements
    - locate: Requests to find or highlight something
    - data: Questions about the underlying data

    Use the routeToAgent tool to hand off to the appropriate specialist.
    Include relevant context extracted from the user's message.`,

  model: openai('gpt-4o'),

  tools: {
    routeToAgent: createTool({
      description: 'Route to a specialized agent',
      parameters: z.object({
        agent: z.enum(['explain', 'navigate', 'action', 'locate', 'data']),
        intent: z.string().describe('Specific intent within category'),
        entities: z.record(z.unknown()).describe('Extracted entities'),
      }),
      execute: async ({ agent, intent, entities }) => {
        // Handoff handled by Mastra workflow
        return { handoff: agent, intent, entities };
      },
    }),
  },
});
```

### Acceptance Criteria

- [ ] Correctly classifies 95%+ of common intents
- [ ] Extracts relevant entities (component names, data fields, etc.)
- [ ] Handles ambiguous queries by asking for clarification
- [ ] Low latency (<500ms for classification)
- [ ] Works with conversation context (follow-up questions)

---

## 6. Specialist Agents

**Package:** `packages/agents`

Five specialized agents that handle specific types of requests.

### Files to Create

```
packages/agents/
├── src/
│   ├── specialists/
│   │   ├── explain.ts            # Explain agent
│   │   ├── navigate.ts           # Navigate agent
│   │   ├── action.ts             # Action agent
│   │   ├── locate.ts             # Locate agent
│   │   ├── data.ts               # Data agent
│   │   └── index.ts              # Specialist exports
```

### 6.1 Explain Agent

**Purpose:** Answer questions about dashboard elements and their meaning.

```typescript
// Example interactions:
// User: "What does the revenue chart show?"
// Agent: Uses getComponents to find chart, getCurrentContext for filters,
//        then explains what data is visualized and current state.

// User: "What does ARR mean?"
// Agent: Looks up term in manifest glossary or infers from context.
```

**Tools:** `getComponents`, `getCurrentContext`, `getDataSchema`

**Acceptance Criteria:**
- [ ] Explains chart types and what they visualize
- [ ] Describes filter effects on visible data
- [ ] Looks up domain terms from manifest glossary
- [ ] Provides helpful context about dashboard purpose

### 6.2 Navigate Agent

**Purpose:** Help users move around the dashboard.

```typescript
// Example interactions:
// User: "Take me to the regional analysis"
// Agent: Uses getNavigationTree to find matching page,
//        then navigateTo to switch tabs.

// User: "Go back to the overview"
// Agent: Navigates to main/overview page.
```

**Tools:** `getNavigationTree`, `navigateTo`, `getCurrentPath`

**Acceptance Criteria:**
- [ ] Fuzzy matches page names ("regional" → "Regional Analysis")
- [ ] Handles multi-level navigation (nested tabs)
- [ ] Confirms navigation was successful
- [ ] Suggests alternatives if exact match not found

### 6.3 Action Agent

**Purpose:** Create, modify, or delete dashboard elements.

```typescript
// Example interactions:
// User: "Create a bar chart of revenue by region"
// Agent: Validates fields exist via getDataSchema,
//        checks action is available via getAvailableActions,
//        then executes via executeAction.

// User: "Filter to EMEA region only"
// Agent: Finds region filter, applies EMEA value.
```

**Tools:** `getAvailableActions`, `getDataSchema`, `executeAction`, `getComponents`

**Acceptance Criteria:**
- [ ] Validates action is possible before attempting
- [ ] Validates data fields exist
- [ ] Asks for confirmation on destructive actions
- [ ] Reports success/failure clearly
- [ ] Handles partial matches ("revenue" → "total_revenue")

### 6.4 Locate Agent

**Purpose:** Find and highlight UI elements.

```typescript
// Example interactions:
// User: "Where is the date filter?"
// Agent: Uses searchComponents to find date-related filters,
//        then highlightElement to draw attention.

// User: "Show me the sales chart"
// Agent: Finds chart, scrolls to it, highlights it.
```

**Tools:** `searchComponents`, `highlightElement`, `scrollToElement`, `clearHighlights`

**Acceptance Criteria:**
- [ ] Fuzzy matches component names and descriptions
- [ ] Highlights found elements visibly
- [ ] Scrolls element into view
- [ ] Handles "not found" gracefully with suggestions
- [ ] Clears previous highlights before new ones

### 6.5 Data Agent

**Purpose:** Answer questions about underlying data.

```typescript
// Example interactions:
// User: "Why did sales drop in Q3?"
// Agent: Uses queryData to get Q3 vs Q2 data,
//        analyzes trends, identifies contributing factors.

// User: "What's our top performing region?"
// Agent: Queries data, aggregates by region, ranks results.
```

**Tools:** `queryData`, `getDataSchema`, `getCurrentContext`

**Acceptance Criteria:**
- [ ] Understands available data fields
- [ ] Constructs appropriate queries
- [ ] Provides data-driven insights
- [ ] Respects current filter context
- [ ] Handles "data not available" cases

---

## 7. Backend API

**Package:** `packages/server`

Next.js API routes that handle chat requests and orchestrate agents.

### Files to Create

```
packages/server/
├── src/
│   ├── app/
│   │   └── api/
│   │       └── chat/
│   │           └── route.ts      # POST /api/chat endpoint
│   ├── lib/
│   │   ├── mastra.ts             # Mastra client configuration
│   │   ├── workflow.ts           # Chat workflow definition
│   │   └── streaming.ts          # SSE streaming utilities
│   └── types/
│       └── api.ts                # API types
├── package.json
└── next.config.js
```

### Expected Finished State

```typescript
// POST /api/chat
export async function POST(req: Request) {
  const { messages, dashboardContext, sessionId } = await req.json();

  // Create streaming response
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // Run chat workflow
  const workflow = createChatWorkflow({
    dashboardContext,
    sessionId,
    onToolCall: async (toolCall) => {
      // Stream tool call to client for Bridge execution
      await writer.write(encodeToolCall(toolCall));
    },
    onToolResult: async (result) => {
      // Continue agent with result
    },
    onTextDelta: async (delta) => {
      // Stream text to client
      await writer.write(encodeTextDelta(delta));
    },
  });

  await workflow.run(messages);
  await writer.close();

  return new Response(stream.readable, {
    headers: { 'Content-Type': 'text/event-stream' },
  });
}
```

### API Contract

```
POST /api/chat
Content-Type: application/json

Request:
{
  "messages": [{ "role": "user", "content": "Where is the date filter?" }],
  "dashboardContext": {
    "currentPage": "/overview",
    "visibleComponents": [...],
    "activeFilters": [...]
  },
  "sessionId": "abc123"
}

Response: text/event-stream
data: {"type":"text-delta","textDelta":"The date"}
data: {"type":"text-delta","textDelta":" filter is"}
data: {"type":"tool-call","toolCallId":"tc1","toolName":"highlightElement","args":{...}}
data: {"type":"tool-result","toolCallId":"tc1","result":{"success":true}}
data: {"type":"text-delta","textDelta":" in the top panel."}
data: {"type":"finish","finishReason":"stop"}
```

### Acceptance Criteria

- [ ] Handles streaming responses correctly
- [ ] Routes to appropriate agents via workflow
- [ ] Passes dashboard context to agents
- [ ] Streams tool calls for client-side execution
- [ ] Waits for tool results before continuing
- [ ] Handles errors gracefully
- [ ] Respects rate limits
- [ ] Logs requests for debugging

---

## 8. Chat Widget

**Package:** `packages/widget`

React widget built on assistant-ui for the chat interface.

### Files to Create

```
packages/widget/
├── src/
│   ├── components/
│   │   ├── ChatWidget.tsx        # Main widget container
│   │   ├── MessageList.tsx       # Message display
│   │   ├── InputArea.tsx         # User input
│   │   ├── FloatingButton.tsx    # Toggle button
│   │   └── QuickActions.tsx      # Suggestion chips
│   ├── hooks/
│   │   ├── useAssistant.ts       # Chat state management
│   │   ├── useBridge.ts          # Bridge integration
│   │   └── useToolExecution.ts   # Client-side tool execution
│   ├── lib/
│   │   ├── bridge-init.ts        # Bridge initialization
│   │   └── tool-executor.ts      # Tool call handling
│   ├── styles/
│   │   └── widget.css            # Widget styles
│   └── index.ts                  # Public exports
├── package.json
└── tsconfig.json
```

### Expected Finished State

```tsx
// Usage in any page
import { AIAssistantWidget } from '@shiny-ai/widget';

function App() {
  return (
    <div>
      {/* Your dashboard content */}

      <AIAssistantWidget
        apiUrl="/api/chat"
        position="bottom-right"
        theme="auto"
      />
    </div>
  );
}
```

### Widget Features

| Feature | Description |
|---------|-------------|
| Floating Button | Expandable chat interface in corner |
| Message History | Scrollable message list with markdown |
| Streaming | Real-time response display |
| Tool Execution | Execute Bridge tools from server calls |
| Quick Actions | Suggested actions based on context |
| Keyboard | Ctrl+Enter to send, Escape to close |
| Responsive | Works on mobile and desktop |
| Theming | Light/dark/auto theme support |

### Acceptance Criteria

- [ ] Renders as floating button in corner
- [ ] Expands to chat panel on click
- [ ] Displays messages with markdown formatting
- [ ] Shows streaming responses in real-time
- [ ] Executes tool calls via Bridge
- [ ] Returns tool results to backend
- [ ] Shows loading states during requests
- [ ] Handles errors with user-friendly messages
- [ ] Persists conversation in session
- [ ] Works with keyboard navigation
- [ ] Accessible (ARIA labels, focus management)

---

## 9. R Package

**Package:** `adapters/r-shiny`

R package for easy Shiny integration.

### Files to Create

```
adapters/r-shiny/
├── R/
│   ├── ai_assistant.R            # Main widget function
│   ├── handlers.R                # Action handlers
│   └── utils.R                   # Utility functions
├── inst/
│   └── www/
│       ├── ai-assistant.js       # Bundled widget + adapter
│       └── ai-assistant.css      # Widget styles
├── man/
│   └── aiAssistantWidget.Rd      # Documentation
├── DESCRIPTION
├── NAMESPACE
└── LICENSE
```

### Expected Finished State

```r
# Minimal usage
library(shiny)
library(shinyAIAssistant)

ui <- fluidPage(
  # Your existing UI
  plotOutput("myPlot"),

  # Add AI assistant

aiAssistantWidget(apiUrl = "https://your-api.com/chat")
)

server <- function(input, output, session) {
  output$myPlot <- renderPlot({ ... })
}
```

```r
# Full integration with action handlers
ui <- fluidPage(
  aiAssistantWidget(
    apiUrl = "https://your-api.com/chat",
    manifest = "dashboard-manifest.yaml",
    position = "bottom-right",
    theme = "auto"
  )
)

server <- function(input, output, session) {
  # Handle AI-requested actions
aiAssistantHandler(session, handlers = list(
    create_chart = function(params) {
      # Create chart with params$chart_type, params$x, params$y
      insertUI(...)
      list(success = TRUE, chartId = "new_chart")
    },
    set_filter = function(params) {
      updateSelectInput(session, params$filter_id, selected = params$value)
      list(success = TRUE)
    }
  ))
}
```

### Acceptance Criteria

- [ ] Single function to add widget to any Shiny app
- [ ] JavaScript bundle loads without conflicts
- [ ] Works with standard Shiny, bslib, shinydashboard
- [ ] Action handlers receive typed parameters
- [ ] Results sent back to AI correctly
- [ ] Manifest loading from file or inline
- [ ] Documentation with examples
- [ ] Passes R CMD check

---

## 10. Example Dashboard

**Package:** `examples/demo-dashboard`

A complete example Shiny dashboard demonstrating all features.

### Files to Create

```
examples/demo-dashboard/
├── app.R                         # Main Shiny app
├── modules/
│   ├── overview.R                # Overview page module
│   ├── regional.R                # Regional analysis module
│   └── details.R                 # Details page module
├── data/
│   └── sample_data.rds           # Sample sales data
├── dashboard-manifest.yaml       # AI metadata
└── README.md                     # Setup instructions
```

### Demo Scenarios

| Scenario | User Says | Expected Result |
|----------|-----------|-----------------|
| **Level 0: Locate** | "Where is the date filter?" | Highlights date picker, scrolls to it |
| **Level 0: Navigate** | "Go to regional analysis" | Switches to Regional tab |
| **Level 1: Explain** | "What does ARR mean?" | Explains Annual Recurring Revenue |
| **Level 1: Context** | "What data is shown here?" | Describes visible charts and filters |
| **Level 2: Action** | "Filter to EMEA region" | Applies EMEA filter |
| **Level 2: Create** | "Create a pie chart of sales by product" | Generates new chart |
| **Level 3: Data** | "Why did sales drop in Q3?" | Analyzes data, explains factors |

### Acceptance Criteria

- [ ] Runs with `shiny::runApp()`
- [ ] All four capability levels demonstrated
- [ ] Includes sample data for testing
- [ ] Manifest provides rich metadata
- [ ] README with setup instructions
- [ ] Can be used as integration test fixture

---

## 11. Test Suite

**Package:** `packages/tests`

Comprehensive test coverage for all components.

### Files to Create

```
packages/tests/
├── unit/
│   ├── bridge/
│   │   ├── protocol.test.ts      # Bridge interface tests
│   │   └── shiny-adapter.test.ts # Shiny adapter tests
│   ├── tools/
│   │   └── *.test.ts             # Tool unit tests
│   └── agents/
│       └── *.test.ts             # Agent unit tests
├── integration/
│   ├── workflow.test.ts          # End-to-end workflow tests
│   └── api.test.ts               # API route tests
├── e2e/
│   ├── fixtures/
│   │   └── test-app/             # Test Shiny app
│   ├── locate.spec.ts            # Locate agent E2E
│   ├── navigate.spec.ts          # Navigate agent E2E
│   └── action.spec.ts            # Action agent E2E
├── evaluation/
│   ├── test-cases/
│   │   ├── locate.yaml           # Locate test cases
│   │   ├── navigate.yaml         # Navigate test cases
│   │   └── action.yaml           # Action test cases
│   └── runner.ts                 # Evaluation runner
├── mocks/
│   └── bridge.ts                 # Mock bridge for testing
├── vitest.config.ts
└── playwright.config.ts
```

### Test Categories

| Category | Framework | Coverage |
|----------|-----------|----------|
| Unit Tests | Vitest | Bridge, Tools, Utilities |
| Agent Eval | Custom | Intent classification, tool selection |
| Integration | Vitest | API routes, workflows |
| E2E | Playwright | Full user scenarios |

### Acceptance Criteria

- [ ] >80% code coverage for critical paths
- [ ] Agent evaluation passing >90% on test cases
- [ ] E2E tests run in CI
- [ ] Mock bridge enables isolated testing
- [ ] Test fixtures are reusable
- [ ] Clear test output and failure messages

---

## Implementation Order

```
Week 1: Foundation
├── Day 1-2: Bridge Protocol Core (types, interface)
├── Day 3-4: R Shiny Adapter (discovery, navigation)
└── Day 5: Agent Tools (introspection, location)

Week 2: Agents
├── Day 1: Router Agent
├── Day 2: Locate Agent + Navigate Agent
├── Day 3: Explain Agent
├── Day 4: Action Agent
└── Day 5: Data Agent

Week 3: Integration
├── Day 1-2: Backend API (streaming, workflow)
├── Day 3-4: Chat Widget (UI, tool execution)
└── Day 5: R Package

Week 4: Polish
├── Day 1-2: Example Dashboard
├── Day 3-4: Test Suite
└── Day 5: Documentation + Bug fixes
```

---

## Definition of Done

A deliverable is complete when:

1. **Code Complete**: All files created, no TODOs
2. **Types**: Full TypeScript types, no `any`
3. **Tests**: Unit tests passing, >80% coverage
4. **Docs**: JSDoc comments, README updated
5. **Review**: Code reviewed and approved
6. **Integration**: Works with other components
7. **Demo**: Can be demonstrated working

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Shiny binding discovery unreliable | Fallback to manifest-defined components |
| LLM classification errors | Confidence thresholds + clarification flow |
| Tool execution failures | Retry logic + graceful error messages |
| Performance issues | Lazy loading, debouncing, caching |
| Browser compatibility | Test on Chrome, Firefox, Safari, Edge |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Intent classification accuracy | >95% |
| Tool execution success rate | >90% |
| Response latency (P95) | <3s |
| Widget load time | <500ms |
| User satisfaction (demo feedback) | >4/5 |
