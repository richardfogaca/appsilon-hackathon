# Shiny Dashboard AI Assistant - Architecture Document

## Executive Summary

A universal, embeddable AI assistant widget that enables natural language interaction with any Shiny dashboard. The system uses a multi-agent architecture to understand user intent, execute actions, and provide contextual assistance.

**Target Stack:**
- **Agent Framework:** Mastra
- **Chat Widget:** assistant-ui
- **AI SDK:** Vercel AI SDK
- **Frontend:** React/Next.js
- **Dashboard Bridge:** Custom adapter layer for R Shiny (extensible to pyshiny, Streamlit, etc.)

---

## Core Design Principles

### 1. Dashboard Agnostic
The system must work with **any** Shiny dashboard without requiring dashboard-specific code changes. The AI learns about the dashboard through:
- Auto-discovery of UI components
- Configuration manifests (optional enhancement)
- Runtime introspection

### 2. Layered Abstraction
```
┌─────────────────────────────────────────────────────┐
│                  assistant-ui Widget                │  ← User Interface
├─────────────────────────────────────────────────────┤
│                  AI SDK / Mastra                    │  ← Agent Orchestration
├─────────────────────────────────────────────────────┤
│              Dashboard Bridge Protocol              │  ← Abstraction Layer
├─────────────────────────────────────────────────────┤
│   R Shiny Adapter  │  pyshiny Adapter  │  Future   │  ← Platform Adapters
└─────────────────────────────────────────────────────┘
```

### 3. Progressive Enhancement
- **Level 0:** Works out-of-box with zero configuration (basic Q&A, navigation)
- **Level 1:** Enhanced with dashboard manifest (rich component awareness)
- **Level 2:** Full integration with action handlers (create/modify charts)

---

## High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                              USER INTERFACE                                   │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │                    assistant-ui Chat Widget                             │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────────┐  │  │
│  │  │ Message List │  │ Input Field  │  │ Quick Actions / Suggestions  │  │  │
│  │  └──────────────┘  └──────────────┘  └──────────────────────────────┘  │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                           AGENT ORCHESTRATION                                 │
│                                                                               │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │
│  │                         ROUTER AGENT (Gate)                              │ │
│  │   Classifies intent → Routes to specialized agent                        │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                    │                                                          │
│       ┌────────────┼────────────┬────────────┬────────────┐                  │
│       ▼            ▼            ▼            ▼            ▼                  │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐            │
│  │ EXPLAIN │ │ NAVIGATE │ │  ACTION  │ │  LOCATE  │ │   DATA   │            │
│  │  Agent  │ │  Agent   │ │  Agent   │ │  Agent   │ │  Agent   │            │
│  └─────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘            │
│       │            │            │            │            │                  │
└───────┼────────────┼────────────┼────────────┼────────────┼──────────────────┘
        │            │            │            │            │
        └────────────┴────────────┴────────────┴────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       DASHBOARD BRIDGE PROTOCOL                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   Introspect │  │   Navigate   │  │    Mutate    │  │    Highlight     │  │
│  │   Commands   │  │   Commands   │  │   Commands   │  │    Commands      │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                          PLATFORM ADAPTERS                                    │
│  ┌───────────────────┐  ┌───────────────────┐  ┌───────────────────────────┐ │
│  │   R Shiny Adapter │  │  pyshiny Adapter  │  │   Generic HTML Adapter    │ │
│  │   (JavaScript)    │  │   (JavaScript)    │  │      (Fallback)           │ │
│  └───────────────────┘  └───────────────────┘  └───────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Component Deep Dive

### 1. Chat Widget Layer (assistant-ui)

The user-facing component that handles all chat interactions.

```typescript
// Widget configuration interface
interface DashboardAssistantConfig {
  // Required
  apiEndpoint: string;

  // Optional enhancements
  dashboardManifest?: DashboardManifest;
  theme?: 'light' | 'dark' | 'auto';
  position?: 'bottom-right' | 'bottom-left' | 'custom';

  // Callbacks for dashboard integration
  onNavigate?: (path: string) => void;
  onHighlight?: (selector: string) => void;
  onAction?: (action: DashboardAction) => Promise<ActionResult>;
}
```

**Key Features:**
- Floating button that expands to chat interface
- Message history with markdown rendering
- Streaming response support
- Quick action buttons for common tasks
- Context-aware suggestions based on current view

### 2. Agent Orchestration Layer (Mastra)

#### 2.1 Router Agent (Gate)

The entry point that classifies user intent and routes to specialized agents.

```typescript
// Intent classification
type UserIntent =
  | 'explain'      // "What does this chart show?"
  | 'navigate'     // "Take me to the sales dashboard"
  | 'action'       // "Create a bar chart of revenue by region"
  | 'locate'       // "Where can I find the date filter?"
  | 'data'         // "Why did sales drop last quarter?"
  | 'help'         // "What can I do here?"
  | 'clarify';     // Ambiguous - needs more info

interface RouterDecision {
  intent: UserIntent;
  confidence: number;
  targetAgent: string;
  extractedEntities: Record<string, unknown>;
}
```

#### 2.2 Specialized Agents

| Agent | Responsibility | Tools |
|-------|---------------|-------|
| **Explain Agent** | Describes UI elements, charts, data meanings | `getComponentMetadata`, `getChartData`, `getTooltipInfo` |
| **Navigate Agent** | Routes user to pages/tabs/sections | `getNavigationTree`, `navigateTo`, `getCurrentLocation` |
| **Action Agent** | Creates/modifies charts, filters, configurations | `createChart`, `updateFilter`, `modifyLayout` |
| **Locate Agent** | Finds and highlights UI elements | `searchComponents`, `highlightElement`, `scrollToElement` |
| **Data Agent** | Answers questions about underlying data | `queryData`, `getDataSchema`, `explainTrend` |

#### 2.3 Agent Composition Pattern

```typescript
// Mastra agent definition pattern
const routerAgent = new Agent({
  name: 'router',
  instructions: `You are a routing agent for a dashboard assistant.
    Analyze user intent and route to the appropriate specialist.

    Available specialists:
    - explain: Questions about what things mean or show
    - navigate: Requests to go somewhere in the dashboard
    - action: Requests to create, modify, or delete elements
    - locate: Requests to find or highlight something
    - data: Questions about the underlying data

    Return the specialist name and extracted entities.`,
  model: openai('gpt-4o'),
  tools: {
    routeToAgent: createTool({
      description: 'Route to a specialized agent',
      parameters: z.object({
        agent: z.enum(['explain', 'navigate', 'action', 'locate', 'data']),
        context: z.record(z.unknown()),
      }),
      execute: async ({ agent, context }) => {
        // Handoff logic
      }
    })
  }
});
```

### 3. Dashboard Bridge Protocol

The abstraction layer that defines how the AI interacts with any dashboard.

```typescript
// Core protocol interface - platform agnostic
interface DashboardBridge {
  // Introspection
  introspect(): Promise<DashboardState>;
  getComponents(): Promise<ComponentDescriptor[]>;
  getNavigationStructure(): Promise<NavigationNode[]>;
  getCurrentContext(): Promise<DashboardContext>;

  // Navigation
  navigateTo(path: string): Promise<void>;
  getCurrentPath(): string;

  // UI Manipulation
  highlightElement(selector: string, options?: HighlightOptions): Promise<void>;
  clearHighlights(): Promise<void>;
  scrollToElement(selector: string): Promise<void>;

  // Actions (Level 2 integration)
  executeAction(action: DashboardAction): Promise<ActionResult>;
  getAvailableActions(): Promise<ActionDescriptor[]>;

  // Data Access
  queryData(query: DataQuery): Promise<DataResult>;
  getDataSchema(): Promise<DataSchema>;
}

// Component descriptor for UI elements
interface ComponentDescriptor {
  id: string;
  type: 'chart' | 'filter' | 'table' | 'input' | 'button' | 'container' | 'unknown';
  subtype?: string;  // 'bar-chart', 'line-chart', 'dropdown', etc.
  label?: string;
  selector: string;
  page?: string;
  metadata?: Record<string, unknown>;
  children?: ComponentDescriptor[];
}

// Dashboard context for agent awareness
interface DashboardContext {
  currentPage: string;
  visibleComponents: ComponentDescriptor[];
  activeFilters: FilterState[];
  selectedData?: unknown;
  userRole?: string;
}
```

### 4. Platform Adapters

#### 4.1 R Shiny Adapter

```typescript
class ShinyAdapter implements DashboardBridge {
  private shiny: typeof Shiny;

  async introspect(): Promise<DashboardState> {
    // Use Shiny's internal binding registry
    const inputs = this.shiny.inputBindings.getBindings();
    const outputs = this.shiny.outputBindings.getBindings();

    return {
      inputs: this.mapBindingsToDescriptors(inputs),
      outputs: this.mapBindingsToDescriptors(outputs),
      // Discover tabs, modals, etc.
    };
  }

  async executeAction(action: DashboardAction): Promise<ActionResult> {
    // Communicate with R backend via custom message handler
    return new Promise((resolve) => {
      this.shiny.setInputValue('__ai_assistant_action__', action, { priority: 'event' });
      this.shiny.addCustomMessageHandler('__ai_assistant_result__', resolve);
    });
  }

  async highlightElement(selector: string, options?: HighlightOptions): Promise<void> {
    const element = document.querySelector(selector);
    if (element) {
      element.classList.add('ai-highlight');
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}
```

#### 4.2 Adapter Factory

```typescript
// Auto-detect and create appropriate adapter
function createDashboardAdapter(): DashboardBridge {
  if (typeof Shiny !== 'undefined') {
    return new ShinyAdapter();
  }
  if (typeof pyshiny !== 'undefined') {
    return new PyShinyAdapter();
  }
  // Fallback to generic HTML introspection
  return new GenericHTMLAdapter();
}
```

---

## Data Flow

### Query Flow (User asks a question)

```
User: "Why did sales drop in Q3?"
         │
         ▼
┌─────────────────┐
│  Router Agent   │ → Classifies as 'data' intent
└─────────────────┘
         │
         ▼
┌─────────────────┐
│   Data Agent    │ → Uses tools to investigate
└─────────────────┘
         │
         ├── getDataSchema() → Understands available data
         ├── queryData({ metric: 'sales', period: 'Q3' })
         ├── getCurrentContext() → What filters are active?
         │
         ▼
┌─────────────────┐
│  Response with  │ → "Sales dropped 15% in Q3. Key factors:
│  insights       │    1. Product X discontinued
│                 │    2. Regional downturn in APAC
│                 │    [View Q3 Analysis →]"
└─────────────────┘
```

### Action Flow (User requests modification)

```
User: "Create a bar chart showing revenue by region"
         │
         ▼
┌─────────────────┐
│  Router Agent   │ → Classifies as 'action' intent
└─────────────────┘
         │
         ▼
┌─────────────────┐
│  Action Agent   │ → Validates action is possible
└─────────────────┘
         │
         ├── getAvailableActions() → Confirms chart creation is supported
         ├── getDataSchema() → Validates 'revenue' and 'region' fields exist
         │
         ▼
┌─────────────────┐
│ executeAction() │ → Sends to Dashboard Bridge
└─────────────────┘
         │
         ▼
┌─────────────────┐
│ Shiny Backend   │ → R code creates/updates the chart
└─────────────────┘
         │
         ▼
┌─────────────────┐
│  Confirmation   │ → "I've created a bar chart showing revenue
│  Response       │    by region. [View Chart →]"
└─────────────────┘
```

---

## Dashboard Manifest Specification

The Dashboard Manifest is a YAML or JSON file that provides rich semantic context about a dashboard. While Level 0 auto-discovery works out-of-box, the manifest enables Level 1 capabilities: meaningful component descriptions, domain terminology, and enhanced AI understanding.

### Purpose

| Without Manifest (Level 0) | With Manifest (Level 1) |
|---------------------------|-------------------------|
| AI sees: `#revenue_chart` (plotly output) | AI knows: "Revenue Trend Chart - shows monthly revenue over the past 12 months" |
| AI guesses: "This is some kind of chart" | AI explains: "This chart displays total revenue in USD, broken down by month" |
| User asks: "What is ARR?" → AI doesn't know | User asks: "What is ARR?" → AI responds: "Annual Recurring Revenue - the yearly value of subscription contracts" |

### Component Responsible

The **Dashboard Bridge** (specifically the platform adapter) is responsible for:
1. Loading the manifest at initialization
2. Parsing and validating the manifest schema
3. Merging manifest metadata with auto-discovered components
4. Providing enriched component data to agents

```
┌─────────────────────────────────────────────────────────────────┐
│                    Manifest Loading Flow                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1. Widget Initialization                                        │
│     └── Check for manifest path in config                        │
│                                                                  │
│  2. Adapter.loadManifest(path)                                   │
│     └── Fetch and parse YAML/JSON                                │
│     └── Validate against schema                                  │
│                                                                  │
│  3. Auto-Discovery (Level 0)                                     │
│     └── Shiny.inputBindings / outputBindings                     │
│     └── DOM introspection                                        │
│                                                                  │
│  4. Merge Strategy                                               │
│     └── Match manifest components to discovered components       │
│     └── Manifest metadata enriches discovered components         │
│     └── Manifest-only components marked as "declared"            │
│                                                                  │
│  5. Agent Access                                                 │
│     └── getComponents() returns enriched descriptors             │
│     └── getGlossary() returns domain terms                       │
│     └── getCurrentContext() includes manifest context            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Manifest Schema

```yaml
# dashboard-manifest.yaml
# Full specification with all available fields

# ============================================
# METADATA (Required)
# ============================================
name: "Sales Analytics Dashboard"
version: "1.0.0"
description: "Comprehensive sales analysis and reporting for the executive team"

# Optional metadata
author: "Data Analytics Team"
lastUpdated: "2024-01-15"
capabilityLevel: "level-1"  # level-0, level-1, level-2, level-3

# ============================================
# AI INSTRUCTIONS (Optional)
# ============================================
# Custom instructions that are prepended to agent system prompts
aiInstructions: |
  This dashboard is used by sales executives to track quarterly performance.
  Always explain metrics in business terms, not technical terms.
  When discussing revenue, always clarify whether it's gross or net.

# ============================================
# GLOSSARY (Optional but Recommended)
# ============================================
# Domain-specific terms the AI should understand
glossary:
  - term: "ARR"
    definition: "Annual Recurring Revenue - the yearly value of subscription contracts"
    aliases: ["annual recurring revenue", "yearly revenue"]

  - term: "MRR"
    definition: "Monthly Recurring Revenue - ARR divided by 12"
    aliases: ["monthly recurring revenue"]

  - term: "Churn"
    definition: "Customer attrition rate - percentage of customers who cancel"
    relatedTerms: ["retention", "ARR"]

  - term: "EMEA"
    definition: "Europe, Middle East, and Africa sales region"

  - term: "APAC"
    definition: "Asia-Pacific sales region"

# ============================================
# NAVIGATION (Optional)
# ============================================
# Describes the dashboard's page/tab structure
# Enhances auto-discovered navigation with descriptions
navigation:
  - id: overview
    path: /
    title: "Overview"
    description: "High-level KPIs and executive summary"
    icon: "dashboard"

  - id: regional
    path: /regional
    title: "Regional Analysis"
    description: "Drill down by geographic region (AMER, EMEA, APAC)"
    icon: "globe"
    children:
      - id: regional-amer
        path: /regional/amer
        title: "Americas"
        description: "North and South America sales performance"
      - id: regional-emea
        path: /regional/emea
        title: "EMEA"
        description: "Europe, Middle East, and Africa sales"

  - id: trends
    path: /trends
    title: "Trend Analysis"
    description: "Historical trends and forecasting"
    icon: "trending-up"

# ============================================
# PAGES AND COMPONENTS (Core Section)
# ============================================
pages:
  - id: overview
    path: /
    title: "Overview"
    description: "High-level KPIs and trends for executive review"

    # Components on this page
    components:
      # KPI Cards
      - id: revenue_kpi
        type: kpi-card
        label: "Total Revenue"
        description: "Sum of all revenue for the selected period"
        dataBinding:
          source: sales_data
          field: revenue.total
          aggregation: sum
        helpText: "Click to see revenue breakdown by product"

      - id: customers_kpi
        type: kpi-card
        label: "Active Customers"
        description: "Count of customers with active subscriptions"
        dataBinding:
          source: customer_data
          field: customer_id
          aggregation: count_distinct

      # Charts
      - id: sales_trend
        type: line-chart
        subtype: plotly
        label: "Revenue Trend"
        description: "Monthly revenue over the past 12 months with year-over-year comparison"
        dataBinding:
          source: sales_data
          fields: [date, revenue, revenue_ly]
        interactivity:
          - hover: "Shows exact revenue and % change"
          - click: "Drills down to daily view"
          - zoom: "Supports date range selection"

      - id: region_breakdown
        type: bar-chart
        subtype: plotly
        label: "Revenue by Region"
        description: "Stacked bar chart showing revenue contribution by region"
        dataBinding:
          source: sales_data
          fields: [region, revenue]
          groupBy: region

      # Filters
      - id: date_filter
        type: filter
        subtype: daterange
        label: "Date Range"
        description: "Filter all charts by date range"
        defaultValue: "last_12_months"
        affects: ["sales_trend", "region_breakdown", "revenue_kpi"]

      - id: region_filter
        type: filter
        subtype: dropdown
        label: "Region"
        description: "Filter to specific geographic region"
        options:
          - value: "all"
            label: "All Regions"
          - value: "AMER"
            label: "Americas"
          - value: "EMEA"
            label: "EMEA"
          - value: "APAC"
            label: "Asia-Pacific"
        affects: ["sales_trend", "region_breakdown"]

  - id: regional
    path: /regional
    title: "Regional Analysis"
    description: "Detailed breakdown by geographic region"

    components:
      - id: region_selector
        type: filter
        subtype: dropdown
        label: "Select Region"
        description: "Choose a region for detailed analysis"

      - id: region_map
        type: chart
        subtype: choropleth
        label: "Revenue Heat Map"
        description: "Geographic visualization of revenue by country"

      - id: regional_table
        type: table
        subtype: DT
        label: "Regional Details"
        description: "Sortable table with regional metrics"
        columns:
          - field: country
            label: "Country"
            sortable: true
          - field: revenue
            label: "Revenue"
            format: currency
            sortable: true
          - field: growth
            label: "YoY Growth"
            format: percentage
            sortable: true

# ============================================
# DATA SOURCES (Level 3 Enhancement)
# ============================================
dataSources:
  - id: sales_data
    name: "Sales Transactions"
    description: "Core sales transaction data updated daily"
    refreshFrequency: "daily"

    fields:
      - name: date
        type: date
        description: "Transaction date"
        filterable: true

      - name: revenue
        type: numeric
        description: "Transaction revenue in USD"
        aggregatable: true
        aggregations: [sum, avg, min, max]

      - name: region
        type: categorical
        description: "Geographic sales region"
        possibleValues: ["AMER", "EMEA", "APAC"]
        filterable: true

      - name: product_category
        type: categorical
        description: "Product category"
        possibleValues: ["Enterprise", "SMB", "Consumer"]
        filterable: true

      - name: customer_id
        type: string
        description: "Unique customer identifier"
        aggregatable: true
        aggregations: [count_distinct]

  - id: customer_data
    name: "Customer Master"
    description: "Customer information and subscription status"

    fields:
      - name: customer_id
        type: string
        description: "Unique customer identifier"

      - name: subscription_status
        type: categorical
        possibleValues: ["active", "churned", "trial"]

      - name: arr
        type: numeric
        description: "Annual Recurring Revenue for this customer"

    relationships:
      - to: sales_data
        foreignKey: customer_id
        type: one-to-many

# ============================================
# ACTIONS (Level 2 Enhancement)
# ============================================
actions:
  - id: create_chart
    name: "Create Chart"
    description: "Create a new visualization on the dashboard"
    category: create
    requiresConfirmation: false

    parameters:
      - name: chart_type
        type: enum
        required: true
        enumValues: [bar, line, pie, scatter, area]
        description: "Type of chart to create"

      - name: x_field
        type: string
        required: true
        description: "Field for X axis"

      - name: y_field
        type: string
        required: true
        description: "Field for Y axis"

      - name: title
        type: string
        required: false
        description: "Chart title"

  - id: set_filter
    name: "Apply Filter"
    description: "Set a filter value on the dashboard"
    category: update
    requiresConfirmation: false

    parameters:
      - name: filter_id
        type: string
        required: true
        description: "ID of the filter component"

      - name: value
        type: any
        required: true
        description: "Value to set"

  - id: export_data
    name: "Export Data"
    description: "Export current view data to CSV or Excel"
    category: create
    requiresConfirmation: true

    parameters:
      - name: format
        type: enum
        enumValues: [csv, xlsx, json]
        default: csv

      - name: include_filters
        type: boolean
        default: true
        description: "Apply current filters to export"

  - id: reset_filters
    name: "Reset Filters"
    description: "Reset all filters to default values"
    category: update
    requiresConfirmation: false

# ============================================
# COMPONENT GROUPS (Optional)
# ============================================
# Logical groupings for easier reference
componentGroups:
  - id: kpis
    label: "Key Performance Indicators"
    components: [revenue_kpi, customers_kpi, arr_kpi, churn_kpi]

  - id: charts
    label: "Visualizations"
    components: [sales_trend, region_breakdown, region_map]

  - id: filters
    label: "Filters"
    components: [date_filter, region_filter, product_filter]
```

### TypeScript Types

```typescript
// manifest-types.ts

interface DashboardManifest {
  // Required metadata
  name: string;
  version: string;
  description: string;

  // Optional metadata
  author?: string;
  lastUpdated?: string;
  capabilityLevel?: CapabilityLevel;

  // AI customization
  aiInstructions?: string;

  // Domain knowledge
  glossary?: GlossaryEntry[];

  // Structure
  navigation?: ManifestNavigationNode[];
  pages?: ManifestPage[];

  // Data (Level 3)
  dataSources?: ManifestDataSource[];

  // Actions (Level 2)
  actions?: ManifestAction[];

  // Organization
  componentGroups?: ComponentGroup[];
}

interface GlossaryEntry {
  term: string;
  definition: string;
  aliases?: string[];
  relatedTerms?: string[];
}

interface ManifestNavigationNode {
  id: string;
  path: string;
  title: string;
  description?: string;
  icon?: string;
  children?: ManifestNavigationNode[];
}

interface ManifestPage {
  id: string;
  path: string;
  title: string;
  description?: string;
  components: ManifestComponent[];
}

interface ManifestComponent {
  id: string;
  type: string;
  subtype?: string;
  label: string;
  description?: string;
  helpText?: string;

  dataBinding?: {
    source: string;
    field?: string;
    fields?: string[];
    aggregation?: string;
    groupBy?: string;
  };

  interactivity?: {
    hover?: string;
    click?: string;
    zoom?: string;
  }[];

  // For filters
  affects?: string[];
  defaultValue?: unknown;
  options?: { value: string; label: string }[];

  // For tables
  columns?: {
    field: string;
    label: string;
    format?: string;
    sortable?: boolean;
  }[];
}

interface ManifestDataSource {
  id: string;
  name: string;
  description?: string;
  refreshFrequency?: string;
  fields: ManifestField[];
  relationships?: {
    to: string;
    foreignKey: string;
    type: 'one-to-one' | 'one-to-many' | 'many-to-many';
  }[];
}

interface ManifestField {
  name: string;
  type: 'string' | 'numeric' | 'date' | 'boolean' | 'categorical';
  description?: string;
  possibleValues?: string[];
  filterable?: boolean;
  aggregatable?: boolean;
  aggregations?: string[];
}

interface ManifestAction {
  id: string;
  name: string;
  description: string;
  category: 'create' | 'update' | 'delete' | 'navigate' | 'configure';
  requiresConfirmation: boolean;
  parameters: ManifestActionParameter[];
}

interface ManifestActionParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'enum' | 'any';
  required: boolean;
  description?: string;
  enumValues?: string[];
  default?: unknown;
}

interface ComponentGroup {
  id: string;
  label: string;
  components: string[];
}
```

### Manifest Loading Implementation

```typescript
// manifest-loader.ts

import yaml from 'js-yaml';
import type { DashboardManifest } from './manifest-types';

interface ManifestLoadResult {
  manifest: DashboardManifest | null;
  error?: string;
  source: 'file' | 'inline' | 'none';
}

/**
 * Loads and validates a dashboard manifest
 */
export async function loadManifest(
  pathOrConfig: string | DashboardManifest | undefined
): Promise<ManifestLoadResult> {
  // No manifest provided
  if (!pathOrConfig) {
    return { manifest: null, source: 'none' };
  }

  // Inline manifest object
  if (typeof pathOrConfig === 'object') {
    const validation = validateManifest(pathOrConfig);
    if (!validation.valid) {
      return { manifest: null, error: validation.error, source: 'inline' };
    }
    return { manifest: pathOrConfig, source: 'inline' };
  }

  // File path - fetch and parse
  try {
    const response = await fetch(pathOrConfig);
    if (!response.ok) {
      return {
        manifest: null,
        error: `Failed to load manifest: ${response.status}`,
        source: 'file'
      };
    }

    const text = await response.text();
    const manifest = pathOrConfig.endsWith('.json')
      ? JSON.parse(text)
      : yaml.load(text) as DashboardManifest;

    const validation = validateManifest(manifest);
    if (!validation.valid) {
      return { manifest: null, error: validation.error, source: 'file' };
    }

    return { manifest, source: 'file' };

  } catch (error) {
    return {
      manifest: null,
      error: `Manifest parsing error: ${error instanceof Error ? error.message : 'Unknown'}`,
      source: 'file'
    };
  }
}

/**
 * Validates manifest structure
 */
function validateManifest(manifest: unknown): { valid: boolean; error?: string } {
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, error: 'Manifest must be an object' };
  }

  const m = manifest as Record<string, unknown>;

  // Required fields
  if (!m.name || typeof m.name !== 'string') {
    return { valid: false, error: 'Manifest requires "name" string field' };
  }
  if (!m.version || typeof m.version !== 'string') {
    return { valid: false, error: 'Manifest requires "version" string field' };
  }

  return { valid: true };
}

/**
 * Merges manifest data with auto-discovered components
 */
export function mergeWithDiscovered(
  discovered: ComponentDescriptor[],
  manifest: DashboardManifest
): ComponentDescriptor[] {
  const manifestComponents = new Map<string, ManifestComponent>();

  // Index manifest components by ID
  for (const page of manifest.pages || []) {
    for (const component of page.components) {
      manifestComponents.set(component.id, component);
    }
  }

  // Enrich discovered components with manifest data
  return discovered.map(component => {
    const manifestData = manifestComponents.get(component.id);

    if (manifestData) {
      return {
        ...component,
        label: manifestData.label || component.label,
        description: manifestData.description || component.description,
        metadata: {
          ...component.metadata,
          helpText: manifestData.helpText,
          dataBinding: manifestData.dataBinding,
          interactivity: manifestData.interactivity,
          manifestDefined: true,
        }
      };
    }

    return component;
  });
}
```

### Integration with Shiny Adapter

```typescript
// In ShinyAdapter class

class ShinyAdapter implements DashboardBridge {
  private manifest: DashboardManifest | null = null;
  private manifestLoaded: boolean = false;

  /**
   * Initialize adapter with optional manifest
   */
  async initialize(config: BridgeConfig): Promise<void> {
    if (config.manifestPath || config.manifest) {
      const result = await loadManifest(config.manifestPath || config.manifest);

      if (result.error) {
        console.warn('[AI Assistant] Manifest load warning:', result.error);
      }

      this.manifest = result.manifest;
      this.manifestLoaded = true;
    }
  }

  /**
   * Returns capability level based on manifest presence
   */
  getCapabilityLevel(): CapabilityLevel {
    if (this.manifest) {
      return this.manifest.capabilityLevel || 'level-1';
    }
    return 'level-0';
  }

  /**
   * Returns components enriched with manifest data
   */
  async getComponents(): Promise<ComponentDescriptor[]> {
    const discovered = await this.discoverComponents();

    if (this.manifest) {
      return mergeWithDiscovered(discovered, this.manifest);
    }

    return discovered;
  }

  /**
   * Returns glossary terms from manifest
   */
  getGlossary(): GlossaryEntry[] {
    return this.manifest?.glossary || [];
  }

  /**
   * Searches glossary for term definitions
   */
  lookupTerm(query: string): GlossaryEntry | undefined {
    if (!this.manifest?.glossary) return undefined;

    const queryLower = query.toLowerCase();

    return this.manifest.glossary.find(entry =>
      entry.term.toLowerCase() === queryLower ||
      entry.aliases?.some(alias => alias.toLowerCase() === queryLower)
    );
  }

  /**
   * Returns AI instructions from manifest
   */
  getAIInstructions(): string | undefined {
    return this.manifest?.aiInstructions;
  }
}
```

### R Package Manifest Support

```r
# R/manifest.R

#' Load Dashboard Manifest
#'
#' @param path Path to manifest YAML or JSON file
#' @return Parsed manifest as list
#' @export
load_manifest <- function(path) {
  if (!file.exists(path)) {
    stop("Manifest file not found: ", path)
  }

  ext <- tools::file_ext(path)

  if (ext == "yaml" || ext == "yml") {
    manifest <- yaml::read_yaml(path)
  } else if (ext == "json") {
    manifest <- jsonlite::fromJSON(path, simplifyVector = FALSE)
  } else {
    stop("Unsupported manifest format. Use .yaml, .yml, or .json")
  }

  validate_manifest(manifest)
  manifest
}

#' Validate Manifest Structure
#'
#' @param manifest Parsed manifest list
validate_manifest <- function(manifest) {
  required_fields <- c("name", "version")

  for (field in required_fields) {
    if (is.null(manifest[[field]])) {
      stop("Manifest missing required field: ", field)
    }
  }

  invisible(TRUE)
}

#' Generate Manifest Template
#'
#' Creates a starter manifest file for a Shiny app
#'
#' @param app_path Path to Shiny app directory
#' @param output_path Where to write the manifest
#' @export
generate_manifest_template <- function(app_path = ".", output_path = "dashboard-manifest.yaml") {
  template <- list(
    name = "My Dashboard",
    version = "1.0.0",
    description = "Description of your dashboard",

    glossary = list(
      list(
        term = "Example Term",
        definition = "Definition of the term"
      )
    ),

    pages = list(
      list(
        id = "main",
        path = "/",
        title = "Main",
        description = "Main dashboard page",
        components = list()
      )
    )
  )

  yaml::write_yaml(template, output_path)
  message("Manifest template created: ", output_path)
}
```

---

## Context Management

The system maintains context across the conversation for coherent multi-turn interactions.

```typescript
interface ConversationContext {
  // Session info
  sessionId: string;
  startedAt: Date;

  // Dashboard state snapshot
  dashboardState: {
    currentPage: string;
    activeFilters: FilterState[];
    recentActions: ActionLog[];
  };

  // Conversation memory
  recentTopics: string[];
  mentionedComponents: string[];
  userPreferences: Record<string, unknown>;

  // Cache for expensive operations
  cachedSchemas: Map<string, DataSchema>;
  cachedComponents: ComponentDescriptor[];
}

// Context is passed to all agents
const agentWithContext = routerAgent.withContext(conversationContext);
```

---

## Security Considerations

### Action Authorization

```typescript
interface ActionAuthorization {
  // Action-level permissions
  allowedActions: ActionType[];

  // Data access controls
  dataAccessLevel: 'read' | 'read-write' | 'admin';

  // Rate limiting
  maxActionsPerMinute: number;

  // Confirmation requirements
  requireConfirmation: ActionType[];  // e.g., ['delete', 'modify_layout']
}

// Validation before executing actions
async function executeWithAuth(
  action: DashboardAction,
  auth: ActionAuthorization
): Promise<ActionResult> {
  if (!auth.allowedActions.includes(action.type)) {
    return { success: false, error: 'Action not permitted' };
  }

  if (auth.requireConfirmation.includes(action.type)) {
    // Return confirmation request to user
    return {
      success: false,
      requiresConfirmation: true,
      message: `Are you sure you want to ${action.description}?`
    };
  }

  return bridge.executeAction(action);
}
```

### Data Sanitization

- All user inputs are sanitized before being used in queries
- LLM outputs are validated against expected schemas
- Sensitive data fields can be marked as excluded from AI access

---

## Directory Structure

```
shiny-ai-assistant/
├── packages/
│   ├── widget/                    # assistant-ui based chat widget
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ChatWidget.tsx
│   │   │   │   ├── MessageList.tsx
│   │   │   │   ├── InputArea.tsx
│   │   │   │   └── QuickActions.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAssistant.ts
│   │   │   │   └── useDashboardBridge.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── agents/                    # Mastra agent definitions
│   │   ├── src/
│   │   │   ├── router/
│   │   │   │   └── index.ts
│   │   │   ├── specialists/
│   │   │   │   ├── explain.ts
│   │   │   │   ├── navigate.ts
│   │   │   │   ├── action.ts
│   │   │   │   ├── locate.ts
│   │   │   │   └── data.ts
│   │   │   ├── tools/
│   │   │   │   ├── introspection.ts
│   │   │   │   ├── navigation.ts
│   │   │   │   ├── mutation.ts
│   │   │   │   └── data-query.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── bridge/                    # Dashboard Bridge Protocol
│   │   ├── src/
│   │   │   ├── protocol/
│   │   │   │   ├── types.ts
│   │   │   │   └── interface.ts
│   │   │   ├── adapters/
│   │   │   │   ├── shiny.ts
│   │   │   │   ├── pyshiny.ts
│   │   │   │   └── generic.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── server/                    # Next.js API routes
│       ├── src/
│       │   ├── app/
│       │   │   └── api/
│       │   │       └── chat/
│       │   │           └── route.ts
│       │   └── lib/
│       │       └── mastra.ts
│       └── package.json
│
├── adapters/
│   └── r-shiny/                   # R package for Shiny integration
│       ├── R/
│       │   ├── ai_assistant.R
│       │   └── handlers.R
│       ├── inst/
│       │   └── www/
│       │       └── ai-assistant.js
│       └── DESCRIPTION
│
├── examples/
│   ├── basic-shiny/               # Minimal integration example
│   └── full-featured/             # Complete feature showcase
│
└── docs/
    ├── ARCHITECTURE.md            # This file
    ├── INTEGRATION_GUIDE.md
    └── API_REFERENCE.md
```

---

## Integration Patterns

### Pattern 1: Zero-Config (Drop-in Widget)

```r
# In your Shiny app
library(shiny)
library(shinyAIAssistant)

ui <- fluidPage(
  # Your existing UI...

  # Just add this one line
  aiAssistantWidget(apiUrl = "https://your-api.com/chat")
)
```

### Pattern 2: Enhanced with Manifest

```r
ui <- fluidPage(
  aiAssistantWidget(
    apiUrl = "https://your-api.com/chat",
    manifest = "dashboard-manifest.yaml"  # Provides rich metadata
  )
)
```

### Pattern 3: Full Integration with Actions

```r
ui <- fluidPage(
  aiAssistantWidget(
    apiUrl = "https://your-api.com/chat",
    manifest = "dashboard-manifest.yaml",
    actionHandler = TRUE  # Enables action execution
  )
)

server <- function(input, output, session) {
  # Handle AI-requested actions
  observeEvent(input$`__ai_assistant_action__`, {
    action <- input$`__ai_assistant_action__`

    result <- switch(action$type,
      "create_chart" = createChart(action$params),
      "set_filter" = setFilter(action$params),
      # ... other actions
    )

    session$sendCustomMessage("__ai_assistant_result__", result)
  })
}
```

---

## Testing Strategy

### Agent Testing

```typescript
// Test router classification
describe('Router Agent', () => {
  it('routes explain intents correctly', async () => {
    const result = await routerAgent.run({
      input: 'What does the revenue chart show?'
    });
    expect(result.agent).toBe('explain');
  });

  it('routes action intents correctly', async () => {
    const result = await routerAgent.run({
      input: 'Create a pie chart of sales by category'
    });
    expect(result.agent).toBe('action');
  });
});
```

### Integration Testing

```typescript
describe('Dashboard Bridge', () => {
  it('discovers Shiny components', async () => {
    const adapter = new ShinyAdapter();
    const components = await adapter.getComponents();

    expect(components).toContainEqual(
      expect.objectContaining({ type: 'chart' })
    );
  });
});
```

---

## Future Extensibility

### Adding New Platform Adapters

1. Implement the `DashboardBridge` interface
2. Register in adapter factory
3. Add platform-specific message handlers

### Adding New Agent Capabilities

1. Create new specialist agent in `agents/specialists/`
2. Register in router agent's routing logic
3. Add corresponding tools

### Voice Interface

The architecture supports adding voice input/output:
- Voice-to-text → Same agent pipeline
- Text-to-speech for responses
- No core architecture changes needed

---

## Appendix: Technology Choices Rationale

| Choice | Reasoning |
|--------|-----------|
| **Mastra** | TypeScript-native, good composability, workflow support |
| **assistant-ui** | Purpose-built for AI chat UIs, React-native, headless option |
| **Vercel AI SDK** | Streaming support, multi-provider, React hooks |
| **Next.js** | API routes, edge runtime, good DX |
| **Bridge Protocol** | Enables platform independence, clean separation |

---

## Related Documentation

This architecture document provides the high-level overview. For detailed specifications, see the following documents:

| Document | Description |
|----------|-------------|
| [DELIVERABLES.md](./DELIVERABLES.md) | All components, acceptance criteria, implementation order, and definition of done |
| [API_SPECIFICATION.md](./API_SPECIFICATION.md) | OpenAPI schema for widget ↔ backend communication, streaming protocol, request/response formats |
| [BRIDGE_PROTOCOL.md](./BRIDGE_PROTOCOL.md) | Dashboard Bridge Protocol specification, widget integration, error handling, real-time state sync |
| [COMPONENT_MAPPING.md](./COMPONENT_MAPPING.md) | Agent specifications, tool definitions, Mastra workflow patterns, router→specialist handoff |
| [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) | Step-by-step integration guide for R Shiny dashboards |
| [TESTING_GUIDE.md](./TESTING_GUIDE.md) | Testing architecture, agent evaluation framework, E2E testing, CI/CD setup |

### Architecture Diagrams

Visual diagrams are available in the `diagrams/` folder:

| Diagram | Description |
|---------|-------------|
| [capability-levels.mmd](./diagrams/capability-levels.mmd) | Progressive capability levels (L0-L3) |
| [agent-flow.mmd](./diagrams/agent-flow.mmd) | Agent orchestration sequence diagram |

### Quick Reference

**Key Sections by Topic:**

- **Widget ↔ Backend API**: See [API_SPECIFICATION.md](./API_SPECIFICATION.md)
- **Widget ↔ Bridge Integration**: See [BRIDGE_PROTOCOL.md#widget-integration](./BRIDGE_PROTOCOL.md#widget--bridge-integration)
- **Error Handling Patterns**: See [BRIDGE_PROTOCOL.md#error-handling](./BRIDGE_PROTOCOL.md#error-handling)
- **Real-time State Sync**: See [BRIDGE_PROTOCOL.md#real-time-state-synchronization](./BRIDGE_PROTOCOL.md#real-time-state-synchronization)
- **Mastra Workflows**: See [COMPONENT_MAPPING.md#mastra-workflow-definitions](./COMPONENT_MAPPING.md#mastra-workflow-definitions)
- **Agent Evaluation**: See [TESTING_GUIDE.md#agent-evaluation-framework](./TESTING_GUIDE.md#agent-evaluation-framework)
- **E2E Testing**: See [TESTING_GUIDE.md#e2e-testing-with-playwright](./TESTING_GUIDE.md#e2e-testing-with-playwright)
