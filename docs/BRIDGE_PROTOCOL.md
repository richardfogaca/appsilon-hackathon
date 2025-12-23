# Dashboard Bridge Protocol Specification

The Bridge Protocol is the abstraction layer that enables the AI assistant to work with any dashboard platform. This document specifies the protocol interface and adapter implementation requirements.

---

## Design Goals

1. **Platform Independence:** Same agent code works with Shiny, pyshiny, Streamlit, etc.
2. **Progressive Capabilities:** Graceful degradation when features aren't available
3. **Minimal Integration Cost:** Basic functionality with near-zero dashboard changes
4. **Rich Integration Path:** Clear upgrade path to full functionality

---

## Capability Levels

```
┌─────────────────────────────────────────────────────────────────┐
│ Level 0: Auto-Discovery                                         │
│ - Basic introspection via DOM/framework internals               │
│ - Navigation detection                                          │
│ - Element location and highlighting                             │
│ Requirements: None (works out of box)                           │
├─────────────────────────────────────────────────────────────────┤
│ Level 1: Enhanced Metadata                                      │
│ - Component descriptions and purposes                           │
│ - Data field documentation                                      │
│ - Custom navigation labels                                      │
│ Requirements: Dashboard manifest YAML/JSON                      │
├─────────────────────────────────────────────────────────────────┤
│ Level 2: Action Execution                                       │
│ - Create/modify/delete visualizations                           │
│ - Apply filters programmatically                                │
│ - Execute custom dashboard functions                            │
│ Requirements: Server-side action handlers                       │
├─────────────────────────────────────────────────────────────────┤
│ Level 3: Deep Data Integration                                  │
│ - Direct data queries                                           │
│ - Real-time aggregations                                        │
│ - Custom analytics functions                                    │
│ Requirements: Data API integration                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## Core Protocol Interface

```typescript
/**
 * The DashboardBridge interface defines all operations the AI assistant
 * can perform on a dashboard. Adapters implement this interface for
 * specific platforms (Shiny, pyshiny, etc.)
 */
interface DashboardBridge {
  // ============================================
  // INTROSPECTION (Level 0)
  // ============================================

  /**
   * Get the current state of the dashboard
   */
  introspect(): Promise<DashboardState>;

  /**
   * Get all discoverable components in the dashboard
   */
  getComponents(): Promise<ComponentDescriptor[]>;

  /**
   * Get the navigation structure (pages, tabs, sections)
   */
  getNavigationStructure(): Promise<NavigationNode[]>;

  /**
   * Get context about the current view
   */
  getCurrentContext(): Promise<DashboardContext>;

  /**
   * Get capability level supported by this adapter
   */
  getCapabilityLevel(): CapabilityLevel;

  // ============================================
  // NAVIGATION (Level 0)
  // ============================================

  /**
   * Navigate to a specific path/page
   */
  navigateTo(path: string): Promise<NavigationResult>;

  /**
   * Get the current navigation path
   */
  getCurrentPath(): string;

  /**
   * Search navigation tree by keyword
   */
  searchNavigation(query: string): Promise<NavigationMatch[]>;

  // ============================================
  // UI MANIPULATION (Level 0)
  // ============================================

  /**
   * Highlight a UI element
   */
  highlightElement(selector: string, options?: HighlightOptions): Promise<void>;

  /**
   * Remove all highlights
   */
  clearHighlights(): Promise<void>;

  /**
   * Scroll viewport to an element
   */
  scrollToElement(selector: string): Promise<void>;

  /**
   * Search for components by description
   */
  searchComponents(query: string): Promise<ComponentMatch[]>;

  // ============================================
  // ACTIONS (Level 2)
  // ============================================

  /**
   * Check if actions are supported
   */
  supportsActions(): boolean;

  /**
   * Get list of available actions
   */
  getAvailableActions(): Promise<ActionDescriptor[]>;

  /**
   * Execute a dashboard action
   */
  executeAction(action: DashboardAction): Promise<ActionResult>;

  /**
   * Validate an action before execution
   */
  validateAction(action: DashboardAction): Promise<ValidationResult>;

  // ============================================
  // DATA ACCESS (Level 3)
  // ============================================

  /**
   * Check if data queries are supported
   */
  supportsDataQueries(): boolean;

  /**
   * Get the data schema
   */
  getDataSchema(): Promise<DataSchema>;

  /**
   * Execute a data query
   */
  queryData(query: DataQuery): Promise<DataResult>;

  // ============================================
  // EVENTS
  // ============================================

  /**
   * Subscribe to dashboard events
   */
  onEvent(event: DashboardEventType, handler: EventHandler): Unsubscribe;
}
```

---

## Type Definitions

### Dashboard State

```typescript
interface DashboardState {
  /** Current page/route */
  currentPage: string;

  /** Active input values (filters, selections) */
  inputs: Record<string, InputValue>;

  /** Visible output components */
  outputs: OutputDescriptor[];

  /** Current user context if available */
  user?: UserContext;

  /** Timestamp of state capture */
  timestamp: number;
}

interface InputValue {
  id: string;
  type: 'select' | 'slider' | 'text' | 'date' | 'checkbox' | 'radio' | 'custom';
  value: unknown;
  label?: string;
}

interface OutputDescriptor {
  id: string;
  type: 'plot' | 'table' | 'text' | 'html' | 'image' | 'custom';
  visible: boolean;
  container?: string;
}
```

### Component Descriptors

```typescript
interface ComponentDescriptor {
  /** Unique identifier */
  id: string;

  /** Component category */
  type: ComponentType;

  /** More specific type (e.g., 'bar-chart', 'dropdown') */
  subtype?: string;

  /** Human-readable label */
  label?: string;

  /** Description of purpose/function */
  description?: string;

  /** CSS selector to locate element */
  selector: string;

  /** Page/route where component exists */
  page?: string;

  /** Additional metadata */
  metadata?: Record<string, unknown>;

  /** Child components */
  children?: ComponentDescriptor[];

  /** Data binding information */
  dataBinding?: {
    source: string;
    fields: string[];
  };
}

type ComponentType =
  | 'chart'
  | 'table'
  | 'filter'
  | 'input'
  | 'button'
  | 'text'
  | 'container'
  | 'navigation'
  | 'modal'
  | 'unknown';
```

### Navigation

```typescript
interface NavigationNode {
  /** Unique identifier */
  id: string;

  /** Display label */
  label: string;

  /** Navigation path/URL */
  path: string;

  /** Node type */
  type: 'page' | 'tab' | 'section' | 'modal';

  /** Parent node ID */
  parent?: string;

  /** Child nodes */
  children?: NavigationNode[];

  /** Icon identifier */
  icon?: string;

  /** Description for AI context */
  description?: string;
}

interface NavigationResult {
  success: boolean;
  newPath?: string;
  error?: string;
}

interface NavigationMatch {
  node: NavigationNode;
  score: number;          // 0-1 relevance score
  matchType: 'exact' | 'fuzzy' | 'partial';
}
```

### UI Manipulation

```typescript
interface HighlightOptions {
  /** Visual style */
  type: 'pulse' | 'outline' | 'spotlight' | 'arrow' | 'tooltip';

  /** Highlight color */
  color?: string;

  /** Duration in ms (0 = persistent) */
  duration?: number;

  /** Text label to show */
  label?: string;

  /** Position of label/arrow */
  labelPosition?: 'top' | 'bottom' | 'left' | 'right';
}

interface ComponentMatch {
  component: ComponentDescriptor;
  score: number;
  matchReason: string;
}
```

### Actions

```typescript
interface ActionDescriptor {
  /** Unique action identifier */
  id: string;

  /** Human-readable name */
  name: string;

  /** Description of what the action does */
  description: string;

  /** Action category */
  category: 'create' | 'update' | 'delete' | 'navigate' | 'configure';

  /** Parameters schema */
  parameters: ActionParameterSchema[];

  /** Required capability level */
  requiredLevel: CapabilityLevel;

  /** Whether action requires confirmation */
  requiresConfirmation: boolean;
}

interface ActionParameterSchema {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'enum';
  required: boolean;
  description: string;
  enumValues?: string[];
  default?: unknown;
}

interface DashboardAction {
  /** Action type ID */
  type: string;

  /** Action parameters */
  params: Record<string, unknown>;

  /** Optional target component */
  targetComponent?: string;
}

interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;

  /** If action created something, its ID */
  createdId?: string;

  /** If confirmation was required */
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

interface ValidationError {
  field: string;
  message: string;
  code: string;
}

interface ValidationWarning {
  field: string;
  message: string;
}
```

### Data Access

```typescript
interface DataSchema {
  /** Available data sources */
  sources: DataSourceDescriptor[];

  /** Relationships between sources */
  relationships?: DataRelationship[];
}

interface DataSourceDescriptor {
  id: string;
  name: string;
  description?: string;
  fields: DataFieldDescriptor[];
}

interface DataFieldDescriptor {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean' | 'array' | 'object';
  description?: string;

  /** For categorical fields */
  possibleValues?: string[];

  /** For numeric fields */
  range?: { min: number; max: number };

  /** Whether this field can be filtered */
  filterable?: boolean;

  /** Whether this field can be aggregated */
  aggregatable?: boolean;
}

interface DataQuery {
  source: string;
  select: string[];
  filters?: QueryFilter[];
  groupBy?: string[];
  orderBy?: QueryOrderBy[];
  limit?: number;
  offset?: number;
  aggregations?: QueryAggregation[];
}

interface QueryFilter {
  field: string;
  operator: 'eq' | 'neq' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'nin' | 'contains' | 'between';
  value: unknown;
}

interface QueryOrderBy {
  field: string;
  direction: 'asc' | 'desc';
}

interface QueryAggregation {
  field: string;
  function: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'distinct';
  alias?: string;
}

interface DataResult {
  data: Record<string, unknown>[];
  totalCount?: number;
  metadata?: {
    executionTime: number;
    queryPlan?: string;
  };
}
```

### Events

```typescript
type DashboardEventType =
  | 'navigation'       // User navigated
  | 'input-change'     // Input value changed
  | 'output-update'    // Output was updated
  | 'error'            // Error occurred
  | 'resize';          // Viewport resized

interface DashboardEvent {
  type: DashboardEventType;
  timestamp: number;
  data: unknown;
}

type EventHandler = (event: DashboardEvent) => void;
type Unsubscribe = () => void;
```

---

## Widget ↔ Bridge Integration

This section describes how the React widget connects to and communicates with the Dashboard Bridge.

### Initialization Sequence

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Widget Initialization Flow                            │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  1. Page Load                                                                │
│     └── Widget script loads                                                  │
│                                                                              │
│  2. Wait for Platform                                                        │
│     └── Poll for Shiny/pyshiny readiness                                     │
│         └── window.Shiny?.shinyapp?.isConnected                              │
│                                                                              │
│  3. Create Bridge                                                            │
│     └── Detect platform → instantiate correct adapter                        │
│         └── ShinyAdapter | PyShinyAdapter | GenericAdapter                   │
│                                                                              │
│  4. Expose Global API                                                        │
│     └── window.__AI_ASSISTANT_BRIDGE__ = bridge                              │
│                                                                              │
│  5. Initialize Widget                                                        │
│     └── Create React root → mount assistant-ui components                    │
│         └── Pass bridge + API config to widget                               │
│                                                                              │
│  6. Signal Ready                                                             │
│     └── Dispatch 'ai-assistant-ready' event                                  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Bridge Initialization Code

```typescript
// bridge-init.ts

import { ShinyAdapter } from './adapters/shiny-adapter';
import { PyShinyAdapter } from './adapters/pyshiny-adapter';
import { GenericAdapter } from './adapters/generic-adapter';
import type { DashboardBridge } from './types';

/**
 * Detects the dashboard platform and returns the appropriate adapter
 */
function detectPlatform(): 'shiny' | 'pyshiny' | 'generic' {
  // R Shiny detection
  if (typeof window.Shiny !== 'undefined' && window.Shiny.inputBindings) {
    return 'shiny';
  }

  // pyshiny detection (similar API, different markers)
  if (typeof window.Shiny !== 'undefined' && window.__pyshiny__) {
    return 'pyshiny';
  }

  // Fallback to generic HTML adapter
  return 'generic';
}

/**
 * Creates the appropriate bridge adapter for the current platform
 */
export function createDashboardBridge(): DashboardBridge {
  const platform = detectPlatform();

  switch (platform) {
    case 'shiny':
      return new ShinyAdapter();
    case 'pyshiny':
      return new PyShinyAdapter();
    default:
      return new GenericAdapter();
  }
}

/**
 * Waits for the dashboard platform to be ready
 */
export function waitForPlatform(timeout = 10000): Promise<void> {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const check = () => {
      // Check if Shiny is connected
      if (window.Shiny?.shinyapp?.isConnected?.()) {
        resolve();
        return;
      }

      // Check if pyshiny is ready
      if (window.__pyshiny__?.ready) {
        resolve();
        return;
      }

      // For generic HTML, just wait for DOM ready
      if (document.readyState === 'complete') {
        resolve();
        return;
      }

      // Timeout check
      if (Date.now() - startTime > timeout) {
        // Resolve anyway for generic adapter fallback
        console.warn('[AI Assistant] Platform detection timed out, using generic adapter');
        resolve();
        return;
      }

      // Retry
      setTimeout(check, 100);
    };

    check();
  });
}

/**
 * Main initialization function
 */
export async function initializeBridge(): Promise<DashboardBridge> {
  // Wait for platform
  await waitForPlatform();

  // Create bridge
  const bridge = createDashboardBridge();

  // Expose globally for widget access
  window.__AI_ASSISTANT_BRIDGE__ = bridge;

  // Signal readiness
  window.dispatchEvent(new CustomEvent('ai-assistant-bridge-ready', {
    detail: {
      platform: detectPlatform(),
      capabilityLevel: bridge.getCapabilityLevel()
    }
  }));

  return bridge;
}

// Type augmentation for window
declare global {
  interface Window {
    __AI_ASSISTANT_BRIDGE__?: DashboardBridge;
    __pyshiny__?: { ready: boolean };
    Shiny?: {
      inputBindings: unknown;
      outputBindings: unknown;
      shinyapp?: {
        isConnected: () => boolean;
      };
      setInputValue: (name: string, value: unknown, opts?: { priority: string }) => void;
      addCustomMessageHandler: (type: string, handler: (data: unknown) => void) => void;
    };
  }
}
```

### Global API Surface

The widget exposes a global API for external integration:

```typescript
// global-api.ts

interface AIAssistantAPI {
  /**
   * The active dashboard bridge instance
   */
  bridge: DashboardBridge;

  /**
   * Open the chat widget
   */
  open(): void;

  /**
   * Close the chat widget
   */
  close(): void;

  /**
   * Toggle the chat widget
   */
  toggle(): void;

  /**
   * Send a message programmatically
   */
  sendMessage(message: string): Promise<void>;

  /**
   * Clear conversation history
   */
  clearHistory(): void;

  /**
   * Get current capability level
   */
  getCapabilityLevel(): CapabilityLevel;

  /**
   * Check if widget is ready
   */
  isReady(): boolean;

  /**
   * Subscribe to widget events
   */
  on(event: WidgetEventType, handler: WidgetEventHandler): Unsubscribe;
}

type WidgetEventType =
  | 'open'
  | 'close'
  | 'message-sent'
  | 'message-received'
  | 'tool-executed'
  | 'error';

interface WidgetEvent {
  type: WidgetEventType;
  data: unknown;
  timestamp: number;
}

type WidgetEventHandler = (event: WidgetEvent) => void;

// Exposed on window.ShinyAIAssistant
window.ShinyAIAssistant = {
  bridge: null as unknown as DashboardBridge,
  isReady: () => false,
  // ... implementation
};
```

### PostMessage Fallback (Iframe Scenarios)

When the widget runs in an iframe (e.g., embedded widget), postMessage is used:

```typescript
// postmessage-bridge.ts

interface BridgeMessage {
  type: 'bridge-request' | 'bridge-response';
  id: string;
  method: keyof DashboardBridge;
  args?: unknown[];
  result?: unknown;
  error?: string;
}

/**
 * PostMessage-based bridge for iframe scenarios
 */
class PostMessageBridge implements DashboardBridge {
  private pendingRequests = new Map<string, {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }>();

  private targetOrigin: string;

  constructor(targetOrigin: string = '*') {
    this.targetOrigin = targetOrigin;

    // Listen for responses
    window.addEventListener('message', (event) => {
      if (event.data?.type === 'bridge-response') {
        const { id, result, error } = event.data as BridgeMessage;
        const pending = this.pendingRequests.get(id);

        if (pending) {
          this.pendingRequests.delete(id);
          if (error) {
            pending.reject(new Error(error));
          } else {
            pending.resolve(result);
          }
        }
      }
    });
  }

  private async call<T>(method: keyof DashboardBridge, args: unknown[] = []): Promise<T> {
    const id = crypto.randomUUID();

    return new Promise((resolve, reject) => {
      this.pendingRequests.set(id, { resolve: resolve as (value: unknown) => void, reject });

      // Send to parent window
      window.parent.postMessage({
        type: 'bridge-request',
        id,
        method,
        args
      } as BridgeMessage, this.targetOrigin);

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`Bridge call ${method} timed out`));
        }
      }, 30000);
    });
  }

  // Implement DashboardBridge methods using call()
  async introspect(): Promise<DashboardState> {
    return this.call('introspect');
  }

  async getComponents(): Promise<ComponentDescriptor[]> {
    return this.call('getComponents');
  }

  async highlightElement(selector: string, options?: HighlightOptions): Promise<void> {
    return this.call('highlightElement', [selector, options]);
  }

  // ... other methods follow same pattern
}

/**
 * Parent window bridge handler (runs in main dashboard window)
 */
function setupPostMessageHandler(bridge: DashboardBridge) {
  window.addEventListener('message', async (event) => {
    if (event.data?.type === 'bridge-request') {
      const { id, method, args } = event.data as BridgeMessage;

      try {
        const bridgeMethod = bridge[method as keyof DashboardBridge];
        if (typeof bridgeMethod === 'function') {
          const result = await (bridgeMethod as Function).apply(bridge, args || []);

          event.source?.postMessage({
            type: 'bridge-response',
            id,
            result
          } as BridgeMessage, { targetOrigin: event.origin });
        }
      } catch (error) {
        event.source?.postMessage({
          type: 'bridge-response',
          id,
          error: error instanceof Error ? error.message : 'Unknown error'
        } as BridgeMessage, { targetOrigin: event.origin });
      }
    }
  });
}
```

### Tool Execution Flow

This section describes how LLM tool calls flow through the system:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        Tool Execution Flow                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  1. LLM decides to call tool (e.g., highlightElement)                        │
│     └── Backend receives tool call in agent                                  │
│                                                                              │
│  2. Backend streams tool-call event to widget                                │
│     └── SSE: {"type":"tool-call","toolName":"highlightElement",...}          │
│                                                                              │
│  3. Widget receives tool-call event                                          │
│     └── onToolCall callback invoked                                          │
│                                                                              │
│  4. Widget executes tool via Bridge                                          │
│     └── bridge.highlightElement("#revenue-chart", {type: "pulse"})           │
│                                                                              │
│  5. Bridge manipulates dashboard                                             │
│     └── Creates highlight overlay on DOM element                             │
│                                                                              │
│  6. Widget sends tool result back to backend                                 │
│     └── POST /api/chat/tool-result                                           │
│                                                                              │
│  7. Backend continues agent with tool result                                 │
│     └── Agent generates final response text                                  │
│                                                                              │
│  8. Response streamed to user                                                │
│     └── "I've highlighted the revenue chart for you."                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Tool Execution Implementation

```typescript
// tool-executor.ts

import type { DashboardBridge } from './types';
import type { ToolCall, ToolResult } from './api-types';

/**
 * Maps tool names to bridge methods
 */
const BRIDGE_TOOLS: Record<string, {
  method: keyof DashboardBridge;
  argMapper: (args: Record<string, unknown>) => unknown[];
}> = {
  // Introspection tools
  getDashboardState: {
    method: 'introspect',
    argMapper: () => []
  },
  getComponents: {
    method: 'getComponents',
    argMapper: () => []
  },
  getCurrentContext: {
    method: 'getCurrentContext',
    argMapper: () => []
  },

  // Navigation tools
  navigateTo: {
    method: 'navigateTo',
    argMapper: (args) => [args.path]
  },
  searchNavigation: {
    method: 'searchNavigation',
    argMapper: (args) => [args.query]
  },

  // UI manipulation tools
  highlightElement: {
    method: 'highlightElement',
    argMapper: (args) => [args.selector, args.options]
  },
  clearHighlights: {
    method: 'clearHighlights',
    argMapper: () => []
  },
  scrollToElement: {
    method: 'scrollToElement',
    argMapper: (args) => [args.selector]
  },
  searchComponents: {
    method: 'searchComponents',
    argMapper: (args) => [args.query]
  },

  // Action tools (Level 2)
  executeAction: {
    method: 'executeAction',
    argMapper: (args) => [args.action]
  },
  validateAction: {
    method: 'validateAction',
    argMapper: (args) => [args.action]
  },
  getAvailableActions: {
    method: 'getAvailableActions',
    argMapper: () => []
  },

  // Data tools (Level 3)
  getDataSchema: {
    method: 'getDataSchema',
    argMapper: () => []
  },
  queryData: {
    method: 'queryData',
    argMapper: (args) => [args.query]
  }
};

/**
 * Executes a tool call via the dashboard bridge
 */
export async function executeBridgeTool(
  bridge: DashboardBridge,
  toolCall: ToolCall
): Promise<ToolResult> {
  const startTime = Date.now();

  try {
    const toolConfig = BRIDGE_TOOLS[toolCall.toolName];

    if (!toolConfig) {
      return {
        toolCallId: toolCall.toolCallId,
        success: false,
        error: `Unknown tool: ${toolCall.toolName}`,
        executionTime: Date.now() - startTime
      };
    }

    const { method, argMapper } = toolConfig;
    const args = argMapper(toolCall.args);

    // Check capability level for Level 2/3 tools
    if (method === 'executeAction' || method === 'validateAction') {
      if (!bridge.supportsActions()) {
        return {
          toolCallId: toolCall.toolCallId,
          success: false,
          error: 'Actions not supported at current capability level',
          executionTime: Date.now() - startTime
        };
      }
    }

    if (method === 'queryData' || method === 'getDataSchema') {
      if (!bridge.supportsDataQueries()) {
        return {
          toolCallId: toolCall.toolCallId,
          success: false,
          error: 'Data queries not supported at current capability level',
          executionTime: Date.now() - startTime
        };
      }
    }

    // Execute the bridge method
    const bridgeMethod = bridge[method] as Function;
    const result = await bridgeMethod.apply(bridge, args);

    return {
      toolCallId: toolCall.toolCallId,
      success: true,
      result,
      executionTime: Date.now() - startTime
    };

  } catch (error) {
    return {
      toolCallId: toolCall.toolCallId,
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      executionTime: Date.now() - startTime
    };
  }
}

/**
 * Widget hook for handling tool calls from streaming response
 */
export function createToolCallHandler(bridge: DashboardBridge) {
  return async (toolCall: ToolCall): Promise<ToolResult> => {
    // Log tool execution for debugging
    console.debug('[AI Assistant] Executing tool:', toolCall.toolName, toolCall.args);

    const result = await executeBridgeTool(bridge, toolCall);

    // Dispatch event for external observers
    window.dispatchEvent(new CustomEvent('ai-assistant-tool-executed', {
      detail: {
        toolCall,
        result
      }
    }));

    return result;
  };
}
```

### Widget Integration with Tool Calls

```typescript
// widget.tsx

import { useChat } from 'ai/react';
import { useEffect, useRef } from 'react';
import { createToolCallHandler } from './tool-executor';
import type { DashboardBridge } from './types';

interface AIAssistantWidgetProps {
  apiUrl: string;
  bridge: DashboardBridge;
  sessionId?: string;
}

export function AIAssistantWidget({ apiUrl, bridge, sessionId }: AIAssistantWidgetProps) {
  const toolCallHandler = useRef(createToolCallHandler(bridge));

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error
  } = useChat({
    api: `${apiUrl}/api/chat`,
    headers: {
      ...(sessionId && { 'x-session-id': sessionId })
    },
    body: {
      // Dashboard context is gathered fresh for each request
      dashboardContext: async () => {
        const context = await bridge.getCurrentContext();
        return {
          currentPage: context.currentPage,
          visibleComponents: context.visibleComponents,
          activeFilters: context.activeFilters,
          availableActions: bridge.supportsActions()
            ? await bridge.getAvailableActions()
            : undefined,
          dataSchema: bridge.supportsDataQueries()
            ? await bridge.getDataSchema()
            : undefined
        };
      }
    },
    // Handle tool calls from the streaming response
    onToolCall: async ({ toolCall }) => {
      const result = await toolCallHandler.current({
        toolCallId: toolCall.toolCallId,
        toolName: toolCall.toolName,
        args: toolCall.args as Record<string, unknown>
      });

      // Return result to be sent back to server
      return result;
    }
  });

  // ... render chat UI
}
```

### Bridge Readiness Detection

```typescript
// readiness.ts

interface BridgeReadinessOptions {
  timeout?: number;
  pollInterval?: number;
}

/**
 * Waits for the bridge to be ready
 */
export function waitForBridge(options: BridgeReadinessOptions = {}): Promise<DashboardBridge> {
  const { timeout = 10000, pollInterval = 100 } = options;

  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const check = () => {
      // Check if bridge is available
      if (window.__AI_ASSISTANT_BRIDGE__) {
        resolve(window.__AI_ASSISTANT_BRIDGE__);
        return;
      }

      // Timeout
      if (Date.now() - startTime > timeout) {
        reject(new Error('Bridge initialization timed out'));
        return;
      }

      // Retry
      setTimeout(check, pollInterval);
    };

    // Also listen for ready event
    const handler = (event: CustomEvent) => {
      if (window.__AI_ASSISTANT_BRIDGE__) {
        resolve(window.__AI_ASSISTANT_BRIDGE__);
      }
    };

    window.addEventListener('ai-assistant-bridge-ready', handler as EventListener);

    check();
  });
}

/**
 * Hook for React components to access the bridge
 */
export function useBridge(): DashboardBridge | null {
  const [bridge, setBridge] = useState<DashboardBridge | null>(null);

  useEffect(() => {
    waitForBridge()
      .then(setBridge)
      .catch((error) => {
        console.error('[AI Assistant] Failed to initialize bridge:', error);
      });
  }, []);

  return bridge;
}
```

---

## Error Handling

This section describes error handling patterns for the bridge protocol.

### Error Categories

```typescript
// errors.ts

/**
 * Error categories for classification and handling
 */
enum BridgeErrorCategory {
  /** Network or connectivity issues */
  NETWORK = 'NETWORK',

  /** Bridge or platform not ready */
  NOT_READY = 'NOT_READY',

  /** Operation timed out */
  TIMEOUT = 'TIMEOUT',

  /** Element or resource not found */
  NOT_FOUND = 'NOT_FOUND',

  /** Action validation failed */
  VALIDATION = 'VALIDATION',

  /** Insufficient capability level */
  CAPABILITY = 'CAPABILITY',

  /** Platform-specific error */
  PLATFORM = 'PLATFORM',

  /** Unknown/unexpected error */
  UNKNOWN = 'UNKNOWN'
}

/**
 * Structured error for bridge operations
 */
interface BridgeError {
  category: BridgeErrorCategory;
  code: string;
  message: string;
  details?: Record<string, unknown>;
  recoverable: boolean;
  suggestedAction?: string;
}

/**
 * Error codes by category
 */
const ERROR_CODES = {
  NETWORK: {
    SHINY_DISCONNECTED: 'Shiny session disconnected',
    API_UNREACHABLE: 'AI API endpoint unreachable',
    SSE_FAILED: 'Server-sent events connection failed'
  },
  NOT_READY: {
    BRIDGE_NOT_INITIALIZED: 'Bridge not yet initialized',
    PLATFORM_NOT_READY: 'Dashboard platform not ready',
    WIDGET_NOT_MOUNTED: 'Widget not yet mounted'
  },
  TIMEOUT: {
    BRIDGE_CALL_TIMEOUT: 'Bridge method call timed out',
    ACTION_TIMEOUT: 'Dashboard action timed out',
    API_TIMEOUT: 'API request timed out'
  },
  NOT_FOUND: {
    ELEMENT_NOT_FOUND: 'DOM element not found',
    COMPONENT_NOT_FOUND: 'Dashboard component not found',
    ACTION_NOT_FOUND: 'Requested action not available'
  },
  VALIDATION: {
    INVALID_PARAMS: 'Invalid action parameters',
    MISSING_REQUIRED: 'Required parameter missing',
    TYPE_MISMATCH: 'Parameter type mismatch'
  },
  CAPABILITY: {
    ACTIONS_NOT_SUPPORTED: 'Actions not supported at current level',
    DATA_NOT_SUPPORTED: 'Data queries not supported',
    FEATURE_DISABLED: 'Feature is disabled'
  }
} as const;
```

### Error Recovery Strategies

```typescript
// recovery.ts

interface RetryOptions {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

const DEFAULT_RETRY_OPTIONS: RetryOptions = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 10000,
  backoffMultiplier: 2
};

/**
 * Exponential backoff retry wrapper
 */
async function withRetry<T>(
  operation: () => Promise<T>,
  options: Partial<RetryOptions> = {}
): Promise<T> {
  const opts = { ...DEFAULT_RETRY_OPTIONS, ...options };
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry non-recoverable errors
      if (!isRecoverableError(error)) {
        throw error;
      }

      if (attempt < opts.maxAttempts) {
        const delay = Math.min(
          opts.baseDelay * Math.pow(opts.backoffMultiplier, attempt - 1),
          opts.maxDelay
        );
        await sleep(delay);
      }
    }
  }

  throw lastError;
}

/**
 * Determines if an error is recoverable
 */
function isRecoverableError(error: unknown): boolean {
  if (error instanceof BridgeOperationError) {
    return error.recoverable;
  }

  // Network errors are generally recoverable
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return true;
  }

  // Timeout errors are recoverable
  if (error instanceof Error && error.message.includes('timeout')) {
    return true;
  }

  return false;
}

/**
 * Recovery strategies for different error types
 */
const RECOVERY_STRATEGIES: Record<BridgeErrorCategory, () => Promise<void>> = {
  [BridgeErrorCategory.NETWORK]: async () => {
    // Wait for reconnection
    await waitForShinyReconnect();
  },

  [BridgeErrorCategory.NOT_READY]: async () => {
    // Re-initialize bridge
    await initializeBridge();
  },

  [BridgeErrorCategory.TIMEOUT]: async () => {
    // Clear any pending operations, retry
  },

  [BridgeErrorCategory.NOT_FOUND]: async () => {
    // Refresh component discovery
    await bridge.getComponents();
  },

  // Non-recoverable categories
  [BridgeErrorCategory.VALIDATION]: async () => {},
  [BridgeErrorCategory.CAPABILITY]: async () => {},
  [BridgeErrorCategory.PLATFORM]: async () => {},
  [BridgeErrorCategory.UNKNOWN]: async () => {}
};
```

### Shiny Session Disconnect Handling

```typescript
// shiny-reconnect.ts

interface ReconnectState {
  disconnectedAt: number | null;
  reconnectAttempts: number;
  isReconnecting: boolean;
}

const reconnectState: ReconnectState = {
  disconnectedAt: null,
  reconnectAttempts: 0,
  isReconnecting: false
};

/**
 * Sets up Shiny disconnect detection and reconnection
 */
function setupShinyReconnectHandler() {
  // Listen for Shiny disconnect
  $(document).on('shiny:disconnected', () => {
    reconnectState.disconnectedAt = Date.now();
    reconnectState.isReconnecting = true;

    // Notify widget of disconnect
    window.dispatchEvent(new CustomEvent('ai-assistant-connection-lost', {
      detail: { reason: 'shiny_disconnected' }
    }));

    // Show reconnection UI
    showReconnectingOverlay();
  });

  // Listen for Shiny reconnect
  $(document).on('shiny:connected', () => {
    if (reconnectState.isReconnecting) {
      reconnectState.disconnectedAt = null;
      reconnectState.reconnectAttempts = 0;
      reconnectState.isReconnecting = false;

      // Notify widget of reconnect
      window.dispatchEvent(new CustomEvent('ai-assistant-connection-restored'));

      // Hide reconnection UI
      hideReconnectingOverlay();

      // Refresh bridge state
      refreshBridgeState();
    }
  });
}

/**
 * Waits for Shiny to reconnect
 */
function waitForShinyReconnect(timeout = 30000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Shiny?.shinyapp?.isConnected?.()) {
      resolve();
      return;
    }

    const handler = () => {
      window.removeEventListener('ai-assistant-connection-restored', handler);
      resolve();
    };

    window.addEventListener('ai-assistant-connection-restored', handler);

    setTimeout(() => {
      window.removeEventListener('ai-assistant-connection-restored', handler);
      reject(new Error('Shiny reconnection timed out'));
    }, timeout);
  });
}

/**
 * Refreshes bridge state after reconnection
 */
async function refreshBridgeState() {
  const bridge = window.__AI_ASSISTANT_BRIDGE__;
  if (!bridge) return;

  // Re-discover components
  await bridge.getComponents();

  // Re-discover navigation
  await bridge.getNavigationStructure();

  // Clear any stale highlights
  await bridge.clearHighlights();
}
```

### User-Facing Error Messages

```typescript
// user-messages.ts

interface UserMessage {
  title: string;
  description: string;
  action?: {
    label: string;
    handler: () => void;
  };
}

/**
 * Maps error categories to user-friendly messages
 */
function getErrorMessage(error: BridgeError): UserMessage {
  switch (error.category) {
    case BridgeErrorCategory.NETWORK:
      return {
        title: 'Connection Lost',
        description: 'The connection to the dashboard was interrupted. Trying to reconnect...',
        action: {
          label: 'Retry Now',
          handler: () => window.location.reload()
        }
      };

    case BridgeErrorCategory.NOT_FOUND:
      return {
        title: 'Element Not Found',
        description: "I couldn't find that element. It may have been removed or the page has changed.",
        action: {
          label: 'Refresh View',
          handler: () => refreshBridgeState()
        }
      };

    case BridgeErrorCategory.TIMEOUT:
      return {
        title: 'Request Timed Out',
        description: 'The operation took too long. Please try again.',
        action: {
          label: 'Try Again',
          handler: () => {} // Will be set by caller
        }
      };

    case BridgeErrorCategory.CAPABILITY:
      return {
        title: 'Feature Not Available',
        description: 'This feature requires additional dashboard configuration.',
      };

    case BridgeErrorCategory.VALIDATION:
      return {
        title: 'Invalid Request',
        description: error.message,
      };

    default:
      return {
        title: 'Something Went Wrong',
        description: 'An unexpected error occurred. Please try again.',
        action: {
          label: 'Retry',
          handler: () => {}
        }
      };
  }
}
```

### API Error Handling

```typescript
// api-errors.ts

/**
 * Handles errors from the AI API
 */
async function handleAPIError(response: Response): Promise<never> {
  let errorData: { error?: string; code?: string } = {};

  try {
    errorData = await response.json();
  } catch {
    // Response may not be JSON
  }

  switch (response.status) {
    case 429:
      throw new BridgeOperationError({
        category: BridgeErrorCategory.NETWORK,
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment.',
        recoverable: true,
        suggestedAction: 'wait_and_retry',
        details: {
          retryAfter: response.headers.get('Retry-After')
        }
      });

    case 401:
    case 403:
      throw new BridgeOperationError({
        category: BridgeErrorCategory.PLATFORM,
        code: 'UNAUTHORIZED',
        message: 'Authentication failed',
        recoverable: false
      });

    case 500:
    case 502:
    case 503:
      throw new BridgeOperationError({
        category: BridgeErrorCategory.NETWORK,
        code: 'SERVER_ERROR',
        message: 'The AI service is temporarily unavailable',
        recoverable: true,
        suggestedAction: 'retry_with_backoff'
      });

    default:
      throw new BridgeOperationError({
        category: BridgeErrorCategory.UNKNOWN,
        code: errorData.code || 'UNKNOWN_ERROR',
        message: errorData.error || 'An unexpected error occurred',
        recoverable: false
      });
  }
}

/**
 * Wraps API calls with error handling
 */
async function safeAPICall<T>(
  request: () => Promise<Response>,
  options: { retries?: number } = {}
): Promise<T> {
  return withRetry(async () => {
    const response = await request();

    if (!response.ok) {
      await handleAPIError(response);
    }

    return response.json() as Promise<T>;
  }, { maxAttempts: options.retries ?? 3 });
}
```

### Error Boundary for Widget

```typescript
// error-boundary.tsx

import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class AIAssistantErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[AI Assistant] Widget error:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="ai-assistant-error">
          <p>Something went wrong with the AI Assistant.</p>
          <button onClick={this.handleReset}>Try Again</button>
        </div>
      );
    }

    return this.props.children;
  }
}
```

---

## Real-time State Synchronization

This section describes how the widget stays synchronized with dashboard state changes.

### Event Subscription Strategy

```typescript
// state-sync.ts

interface StateSyncConfig {
  /** Debounce delay for rapid updates (ms) */
  debounceDelay: number;

  /** Events to subscribe to */
  events: DashboardEventType[];

  /** Whether to sync on visibility change */
  syncOnVisibilityChange: boolean;
}

const DEFAULT_SYNC_CONFIG: StateSyncConfig = {
  debounceDelay: 250,
  events: ['input-change', 'output-update', 'navigation'],
  syncOnVisibilityChange: true
};

/**
 * Manages real-time state synchronization
 */
class StateSync {
  private bridge: DashboardBridge;
  private config: StateSyncConfig;
  private unsubscribers: Unsubscribe[] = [];
  private pendingSync: ReturnType<typeof setTimeout> | null = null;
  private listeners: Set<(state: DashboardState) => void> = new Set();
  private currentState: DashboardState | null = null;

  constructor(bridge: DashboardBridge, config: Partial<StateSyncConfig> = {}) {
    this.bridge = bridge;
    this.config = { ...DEFAULT_SYNC_CONFIG, ...config };
  }

  /**
   * Starts listening for state changes
   */
  start(): void {
    // Subscribe to dashboard events
    for (const event of this.config.events) {
      const unsub = this.bridge.onEvent(event, () => {
        this.scheduleSync();
      });
      this.unsubscribers.push(unsub);
    }

    // Sync on visibility change
    if (this.config.syncOnVisibilityChange) {
      const visibilityHandler = () => {
        if (document.visibilityState === 'visible') {
          this.syncNow();
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);
      this.unsubscribers.push(() => {
        document.removeEventListener('visibilitychange', visibilityHandler);
      });
    }

    // Initial sync
    this.syncNow();
  }

  /**
   * Stops listening for state changes
   */
  stop(): void {
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    if (this.pendingSync) {
      clearTimeout(this.pendingSync);
      this.pendingSync = null;
    }
  }

  /**
   * Schedules a debounced sync
   */
  private scheduleSync(): void {
    if (this.pendingSync) {
      clearTimeout(this.pendingSync);
    }

    this.pendingSync = setTimeout(() => {
      this.syncNow();
      this.pendingSync = null;
    }, this.config.debounceDelay);
  }

  /**
   * Performs immediate state sync
   */
  async syncNow(): Promise<void> {
    try {
      const newState = await this.bridge.introspect();

      // Check if state actually changed
      if (this.hasStateChanged(newState)) {
        this.currentState = newState;
        this.notifyListeners(newState);
      }
    } catch (error) {
      console.warn('[AI Assistant] State sync failed:', error);
    }
  }

  /**
   * Adds a state change listener
   */
  onStateChange(listener: (state: DashboardState) => void): Unsubscribe {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /**
   * Gets current state
   */
  getState(): DashboardState | null {
    return this.currentState;
  }

  private hasStateChanged(newState: DashboardState): boolean {
    if (!this.currentState) return true;

    // Compare relevant state properties
    return (
      this.currentState.currentPage !== newState.currentPage ||
      JSON.stringify(this.currentState.inputs) !== JSON.stringify(newState.inputs) ||
      this.currentState.outputs.length !== newState.outputs.length
    );
  }

  private notifyListeners(state: DashboardState): void {
    for (const listener of this.listeners) {
      try {
        listener(state);
      } catch (error) {
        console.error('[AI Assistant] State listener error:', error);
      }
    }
  }
}
```

### Context Refresh for Conversations

```typescript
// context-refresh.ts

interface ConversationContext {
  dashboardState: DashboardState;
  visibleComponents: ComponentDescriptor[];
  activeFilters: { id: string; value: unknown; label?: string }[];
  navigationPath: string;
  lastRefreshed: number;
}

/**
 * Provides fresh context for each AI request
 */
class ContextProvider {
  private bridge: DashboardBridge;
  private stateSync: StateSync;
  private cachedContext: ConversationContext | null = null;
  private cacheMaxAge: number = 5000; // 5 seconds

  constructor(bridge: DashboardBridge, stateSync: StateSync) {
    this.bridge = bridge;
    this.stateSync = stateSync;

    // Invalidate cache on state changes
    this.stateSync.onStateChange(() => {
      this.cachedContext = null;
    });
  }

  /**
   * Gets current context for AI request
   */
  async getContext(): Promise<ConversationContext> {
    // Use cache if fresh
    if (this.cachedContext && Date.now() - this.cachedContext.lastRefreshed < this.cacheMaxAge) {
      return this.cachedContext;
    }

    // Gather fresh context
    const [state, components] = await Promise.all([
      this.bridge.introspect(),
      this.bridge.getComponents()
    ]);

    const visibleComponents = components.filter(c => {
      const el = document.querySelector(c.selector);
      return el && (el as HTMLElement).offsetParent !== null;
    });

    const activeFilters = Object.entries(state.inputs)
      .filter(([_, input]) => input.value !== null && input.value !== '')
      .map(([id, input]) => ({
        id,
        value: input.value,
        label: input.label
      }));

    this.cachedContext = {
      dashboardState: state,
      visibleComponents,
      activeFilters,
      navigationPath: this.bridge.getCurrentPath(),
      lastRefreshed: Date.now()
    };

    return this.cachedContext;
  }

  /**
   * Forces context refresh
   */
  invalidate(): void {
    this.cachedContext = null;
  }
}
```

### Partial State Updates

```typescript
// partial-updates.ts

interface StateUpdate {
  type: 'input-change' | 'output-update' | 'navigation';
  target: string;
  oldValue?: unknown;
  newValue: unknown;
  timestamp: number;
}

/**
 * Tracks incremental state changes for efficient updates
 */
class IncrementalStateTracker {
  private updates: StateUpdate[] = [];
  private maxHistory: number = 100;

  /**
   * Records a state update
   */
  recordUpdate(update: Omit<StateUpdate, 'timestamp'>): void {
    this.updates.push({
      ...update,
      timestamp: Date.now()
    });

    // Trim old updates
    if (this.updates.length > this.maxHistory) {
      this.updates = this.updates.slice(-this.maxHistory);
    }
  }

  /**
   * Gets updates since a timestamp
   */
  getUpdatesSince(timestamp: number): StateUpdate[] {
    return this.updates.filter(u => u.timestamp > timestamp);
  }

  /**
   * Gets summary of recent changes for AI context
   */
  getRecentChangesSummary(): string {
    const recent = this.updates.slice(-10);
    if (recent.length === 0) return '';

    const summary = recent.map(u => {
      switch (u.type) {
        case 'input-change':
          return `Filter "${u.target}" changed to "${u.newValue}"`;
        case 'navigation':
          return `Navigated to "${u.newValue}"`;
        case 'output-update':
          return `Chart "${u.target}" updated`;
        default:
          return null;
      }
    }).filter(Boolean);

    return summary.join('; ');
  }

  /**
   * Clears update history
   */
  clear(): void {
    this.updates = [];
  }
}
```

### React Hook for State Sync

```typescript
// use-dashboard-state.ts

import { useState, useEffect, useCallback } from 'react';

interface UseDashboardStateOptions {
  /** Refresh interval in ms (0 = no polling) */
  pollInterval?: number;

  /** Auto-refresh on visibility change */
  refreshOnFocus?: boolean;
}

/**
 * React hook for dashboard state synchronization
 */
function useDashboardState(options: UseDashboardStateOptions = {}) {
  const { pollInterval = 0, refreshOnFocus = true } = options;

  const [state, setState] = useState<DashboardState | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const bridge = useBridge();

  const refresh = useCallback(async () => {
    if (!bridge) return;

    try {
      setIsLoading(true);
      const newState = await bridge.introspect();
      setState(newState);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [bridge]);

  // Initial load
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Polling
  useEffect(() => {
    if (pollInterval <= 0) return;

    const interval = setInterval(refresh, pollInterval);
    return () => clearInterval(interval);
  }, [pollInterval, refresh]);

  // Visibility change
  useEffect(() => {
    if (!refreshOnFocus) return;

    const handler = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };

    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [refreshOnFocus, refresh]);

  // Event subscriptions
  useEffect(() => {
    if (!bridge) return;

    const unsubs: Unsubscribe[] = [];

    unsubs.push(bridge.onEvent('input-change', refresh));
    unsubs.push(bridge.onEvent('output-update', refresh));
    unsubs.push(bridge.onEvent('navigation', refresh));

    return () => unsubs.forEach(u => u());
  }, [bridge, refresh]);

  return {
    state,
    error,
    isLoading,
    refresh
  };
}
```

---

## R Shiny Adapter Implementation

### JavaScript Bridge (Client-Side)

```typescript
// shiny-adapter.ts

class ShinyAdapter implements DashboardBridge {
  private shiny: typeof Shiny;
  private highlights: HTMLElement[] = [];

  constructor() {
    if (typeof Shiny === 'undefined') {
      throw new Error('Shiny not found. Ensure this runs in a Shiny app.');
    }
    this.shiny = Shiny;
  }

  getCapabilityLevel(): CapabilityLevel {
    // Check what's available
    if (this.shiny.inputBindings) {
      return 'level-0'; // Basic introspection always works
    }
    return 'level-0';
  }

  async introspect(): Promise<DashboardState> {
    const inputs: Record<string, InputValue> = {};
    const outputs: OutputDescriptor[] = [];

    // Get all input bindings
    const inputBindings = this.shiny.inputBindings.getBindings();
    for (const binding of inputBindings) {
      const elements = document.querySelectorAll(binding.find);
      elements.forEach((el) => {
        const id = el.id;
        if (id) {
          inputs[id] = {
            id,
            type: this.mapBindingType(binding),
            value: this.shiny.inputBindings.getValue(el, binding),
            label: this.findLabel(el),
          };
        }
      });
    }

    // Get all output bindings
    const outputBindings = this.shiny.outputBindings.getBindings();
    for (const binding of outputBindings) {
      const elements = document.querySelectorAll(binding.find);
      elements.forEach((el) => {
        outputs.push({
          id: el.id,
          type: this.mapOutputType(binding),
          visible: this.isVisible(el),
          container: el.closest('.shiny-bound-output')?.id,
        });
      });
    }

    return {
      currentPage: window.location.pathname,
      inputs,
      outputs,
      timestamp: Date.now(),
    };
  }

  async getComponents(): Promise<ComponentDescriptor[]> {
    const components: ComponentDescriptor[] = [];

    // Discover inputs
    document.querySelectorAll('.shiny-input-container').forEach((el) => {
      const input = el.querySelector('input, select, textarea');
      if (input) {
        components.push({
          id: input.id,
          type: 'input',
          subtype: this.getInputSubtype(input),
          label: el.querySelector('label')?.textContent || undefined,
          selector: `#${input.id}`,
          page: window.location.pathname,
        });
      }
    });

    // Discover outputs (charts, tables, etc.)
    document.querySelectorAll('.shiny-bound-output').forEach((el) => {
      components.push({
        id: el.id,
        type: this.inferOutputType(el),
        subtype: this.inferChartType(el),
        selector: `#${el.id}`,
        page: window.location.pathname,
      });
    });

    // Discover navigation elements (tabs, navbars)
    document.querySelectorAll('.nav-tabs .nav-link, .navbar-nav .nav-link').forEach((el) => {
      const href = el.getAttribute('href') || el.getAttribute('data-value');
      components.push({
        id: href || el.textContent?.toLowerCase().replace(/\s+/g, '-') || '',
        type: 'navigation',
        label: el.textContent || undefined,
        selector: this.generateSelector(el as HTMLElement),
        page: window.location.pathname,
      });
    });

    return components;
  }

  async getNavigationStructure(): Promise<NavigationNode[]> {
    const nodes: NavigationNode[] = [];

    // Discover tabsets
    document.querySelectorAll('.nav-tabs, .nav-pills').forEach((tabset) => {
      tabset.querySelectorAll('.nav-link').forEach((tab) => {
        const value = tab.getAttribute('data-value') ||
                      tab.getAttribute('href')?.replace('#', '') ||
                      tab.textContent;
        nodes.push({
          id: value || '',
          label: tab.textContent || '',
          path: value || '',
          type: 'tab',
        });
      });
    });

    // Discover sidebar navigation
    document.querySelectorAll('.sidebar-menu .menu-item, [data-toggle="tab"]').forEach((item) => {
      const link = item.querySelector('a') || item;
      nodes.push({
        id: link.getAttribute('data-value') || link.getAttribute('href') || '',
        label: link.textContent || '',
        path: link.getAttribute('data-value') || link.getAttribute('href') || '',
        type: 'page',
      });
    });

    return nodes;
  }

  async getCurrentContext(): Promise<DashboardContext> {
    const state = await this.introspect();
    const components = await this.getComponents();

    return {
      currentPage: state.currentPage,
      visibleComponents: components.filter((c) =>
        document.querySelector(c.selector)?.checkVisibility?.() ?? true
      ),
      activeFilters: Object.entries(state.inputs)
        .filter(([_, input]) => input.value !== null && input.value !== '')
        .map(([id, input]) => ({
          id,
          value: input.value,
          label: input.label,
        })),
    };
  }

  async navigateTo(path: string): Promise<NavigationResult> {
    // Try clicking a tab
    const tab = document.querySelector(`[data-value="${path}"], [href="#${path}"]`);
    if (tab) {
      (tab as HTMLElement).click();
      return { success: true, newPath: path };
    }

    // Try URL navigation
    const link = document.querySelector(`a[href="${path}"]`);
    if (link) {
      (link as HTMLElement).click();
      return { success: true, newPath: path };
    }

    // Try Shiny updateTabsetPanel via custom handler
    return new Promise((resolve) => {
      this.shiny.setInputValue('__ai_navigate__', path, { priority: 'event' });
      setTimeout(() => {
        resolve({ success: true, newPath: path });
      }, 100);
    });
  }

  getCurrentPath(): string {
    // Check active tab
    const activeTab = document.querySelector('.nav-link.active');
    if (activeTab) {
      return activeTab.getAttribute('data-value') ||
             activeTab.getAttribute('href')?.replace('#', '') ||
             '';
    }
    return window.location.pathname;
  }

  async searchNavigation(query: string): Promise<NavigationMatch[]> {
    const nodes = await this.getNavigationStructure();
    const queryLower = query.toLowerCase();

    return nodes
      .map((node) => {
        const labelMatch = node.label.toLowerCase().includes(queryLower);
        const idMatch = node.id.toLowerCase().includes(queryLower);
        const descMatch = node.description?.toLowerCase().includes(queryLower);

        let score = 0;
        let matchType: 'exact' | 'fuzzy' | 'partial' = 'partial';

        if (node.label.toLowerCase() === queryLower) {
          score = 1;
          matchType = 'exact';
        } else if (labelMatch) {
          score = 0.8;
          matchType = 'fuzzy';
        } else if (idMatch || descMatch) {
          score = 0.5;
          matchType = 'partial';
        }

        return { node, score, matchType };
      })
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  async highlightElement(selector: string, options?: HighlightOptions): Promise<void> {
    const element = document.querySelector(selector) as HTMLElement;
    if (!element) return;

    const opts = {
      type: 'pulse',
      color: '#3b82f6',
      duration: 3000,
      ...options,
    };

    // Create highlight overlay
    const overlay = document.createElement('div');
    overlay.className = `ai-highlight ai-highlight--${opts.type}`;
    overlay.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 10000;
      border: 3px solid ${opts.color};
      border-radius: 4px;
      animation: ai-pulse 1.5s ease-in-out infinite;
    `;

    // Position overlay
    const rect = element.getBoundingClientRect();
    overlay.style.top = `${rect.top + window.scrollY - 4}px`;
    overlay.style.left = `${rect.left + window.scrollX - 4}px`;
    overlay.style.width = `${rect.width + 8}px`;
    overlay.style.height = `${rect.height + 8}px`;

    // Add label if provided
    if (opts.label) {
      const label = document.createElement('span');
      label.className = 'ai-highlight__label';
      label.textContent = opts.label;
      label.style.cssText = `
        position: absolute;
        top: -28px;
        left: 0;
        background: ${opts.color};
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 12px;
        font-weight: 500;
      `;
      overlay.appendChild(label);
    }

    document.body.appendChild(overlay);
    this.highlights.push(overlay);

    // Auto-remove if duration specified
    if (opts.duration > 0) {
      setTimeout(() => {
        overlay.remove();
        this.highlights = this.highlights.filter((h) => h !== overlay);
      }, opts.duration);
    }
  }

  async clearHighlights(): Promise<void> {
    this.highlights.forEach((h) => h.remove());
    this.highlights = [];
  }

  async scrollToElement(selector: string): Promise<void> {
    const element = document.querySelector(selector);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async searchComponents(query: string): Promise<ComponentMatch[]> {
    const components = await this.getComponents();
    const queryLower = query.toLowerCase();

    return components
      .map((component) => {
        let score = 0;
        let matchReason = '';

        if (component.label?.toLowerCase().includes(queryLower)) {
          score = 0.9;
          matchReason = `Label contains "${query}"`;
        } else if (component.id.toLowerCase().includes(queryLower)) {
          score = 0.7;
          matchReason = `ID contains "${query}"`;
        } else if (component.type.includes(queryLower)) {
          score = 0.5;
          matchReason = `Type matches "${query}"`;
        }

        return { component, score, matchReason };
      })
      .filter((m) => m.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  // ============================================
  // LEVEL 2: Actions (requires server handler)
  // ============================================

  supportsActions(): boolean {
    // Check if action handler is registered
    return typeof this.shiny.addCustomMessageHandler === 'function';
  }

  async getAvailableActions(): Promise<ActionDescriptor[]> {
    return new Promise((resolve) => {
      const handler = (actions: ActionDescriptor[]) => resolve(actions);
      this.shiny.addCustomMessageHandler('__ai_available_actions__', handler);
      this.shiny.setInputValue('__ai_get_actions__', Date.now(), { priority: 'event' });

      // Timeout fallback
      setTimeout(() => resolve([]), 1000);
    });
  }

  async executeAction(action: DashboardAction): Promise<ActionResult> {
    return new Promise((resolve) => {
      this.shiny.addCustomMessageHandler('__ai_action_result__', resolve);
      this.shiny.setInputValue('__ai_action__', action, { priority: 'event' });

      // Timeout
      setTimeout(() => resolve({
        success: false,
        error: 'Action timed out'
      }), 10000);
    });
  }

  async validateAction(action: DashboardAction): Promise<ValidationResult> {
    // Client-side validation
    const actions = await this.getAvailableActions();
    const actionDef = actions.find((a) => a.id === action.type);

    if (!actionDef) {
      return {
        valid: false,
        errors: [{ field: 'type', message: 'Unknown action type', code: 'UNKNOWN_ACTION' }],
        warnings: [],
      };
    }

    // Validate required parameters
    const errors: ValidationError[] = [];
    for (const param of actionDef.parameters) {
      if (param.required && !(param.name in action.params)) {
        errors.push({
          field: param.name,
          message: `Required parameter "${param.name}" is missing`,
          code: 'MISSING_REQUIRED',
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings: [],
    };
  }

  // ============================================
  // LEVEL 3: Data (requires data API)
  // ============================================

  supportsDataQueries(): boolean {
    return false; // Override in enhanced adapter
  }

  async getDataSchema(): Promise<DataSchema> {
    throw new Error('Data queries not supported at current capability level');
  }

  async queryData(query: DataQuery): Promise<DataResult> {
    throw new Error('Data queries not supported at current capability level');
  }

  // ============================================
  // Events
  // ============================================

  onEvent(event: DashboardEventType, handler: EventHandler): Unsubscribe {
    const shinyHandler = (data: unknown) => {
      handler({ type: event, timestamp: Date.now(), data });
    };

    switch (event) {
      case 'input-change':
        // Listen to Shiny input changes
        $(document).on('shiny:inputchanged', shinyHandler);
        return () => $(document).off('shiny:inputchanged', shinyHandler);

      case 'output-update':
        $(document).on('shiny:value', shinyHandler);
        return () => $(document).off('shiny:value', shinyHandler);

      default:
        return () => {};
    }
  }

  // ============================================
  // Private helpers
  // ============================================

  private mapBindingType(binding: any): InputValue['type'] {
    const name = binding.name || '';
    if (name.includes('select')) return 'select';
    if (name.includes('slider')) return 'slider';
    if (name.includes('date')) return 'date';
    if (name.includes('checkbox')) return 'checkbox';
    if (name.includes('radio')) return 'radio';
    return 'text';
  }

  private mapOutputType(binding: any): OutputDescriptor['type'] {
    const name = binding.name || '';
    if (name.includes('plot') || name.includes('image')) return 'plot';
    if (name.includes('table') || name.includes('datatable')) return 'table';
    if (name.includes('html')) return 'html';
    return 'text';
  }

  private getInputSubtype(input: Element): string {
    const type = input.getAttribute('type');
    const tagName = input.tagName.toLowerCase();
    if (tagName === 'select') return 'dropdown';
    if (type === 'range') return 'slider';
    if (type === 'date') return 'date-picker';
    if (type === 'checkbox') return 'checkbox';
    return type || 'text';
  }

  private inferOutputType(el: Element): ComponentType {
    if (el.querySelector('svg, canvas')) return 'chart';
    if (el.querySelector('table')) return 'table';
    return 'unknown';
  }

  private inferChartType(el: Element): string | undefined {
    // Try to detect chart type from class names or content
    const classes = el.className;
    if (classes.includes('plotly')) return 'plotly';
    if (classes.includes('highchart')) return 'highcharts';
    if (classes.includes('echarts')) return 'echarts';
    return undefined;
  }

  private findLabel(el: Element): string | undefined {
    // Look for associated label
    const container = el.closest('.shiny-input-container');
    return container?.querySelector('label')?.textContent || undefined;
  }

  private isVisible(el: Element): boolean {
    return (el as HTMLElement).offsetParent !== null;
  }

  private generateSelector(el: HTMLElement): string {
    if (el.id) return `#${el.id}`;

    const path: string[] = [];
    let current: HTMLElement | null = el;

    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      if (current.className) {
        selector += '.' + current.className.split(' ').join('.');
      }
      path.unshift(selector);
      current = current.parentElement;
    }

    return path.join(' > ');
  }
}
```

### R Package Integration

```r
# R/ai_assistant.R

#' Add AI Assistant Widget to Shiny App
#'
#' @param apiUrl URL of the AI assistant API
#' @param manifest Optional path to dashboard manifest file
#' @param actionHandler Enable action handling (requires server-side setup)
#' @param theme Widget theme ('light', 'dark', 'auto')
#' @param position Widget position ('bottom-right', 'bottom-left')
#'
#' @export
aiAssistantWidget <- function(
  apiUrl,
  manifest = NULL,
  actionHandler = FALSE,
  theme = "auto",
  position = "bottom-right"
) {
  deps <- list(
    htmltools::htmlDependency(
      name = "ai-assistant",
      version = "1.0.0",
      src = system.file("www", package = "shinyAIAssistant"),
      script = "ai-assistant.js",
      stylesheet = "ai-assistant.css"
    )
  )

  config <- list(
    apiUrl = apiUrl,
    manifest = manifest,
    actionHandler = actionHandler,
    theme = theme,
    position = position
  )

  tagList(
    deps,
    tags$div(
      id = "ai-assistant-root",
      `data-config` = jsonlite::toJSON(config, auto_unbox = TRUE)
    ),
    tags$script(HTML("
      document.addEventListener('DOMContentLoaded', function() {
        const root = document.getElementById('ai-assistant-root');
        const config = JSON.parse(root.dataset.config);
        window.ShinyAIAssistant.init(config);
      });
    "))
  )
}

#' Setup AI Assistant Server Handlers
#'
#' Call this in your server function to enable AI-driven actions
#'
#' @param session Shiny session object
#' @param actions List of action handlers
#'
#' @export
setupAIAssistantHandlers <- function(session, actions = list()) {
  # Navigation handler
  observeEvent(session$input$`__ai_navigate__`, {
    target <- session$input$`__ai_navigate__`
    # Handle navigation based on your app structure
    # e.g., updateTabsetPanel, updateNavbarPage, etc.
  })

  # Action handler
  observeEvent(session$input$`__ai_action__`, {
    action <- session$input$`__ai_action__`

    result <- tryCatch({
      handler <- actions[[action$type]]
      if (is.null(handler)) {
        list(success = FALSE, error = paste("Unknown action:", action$type))
      } else {
        handler(action$params, session)
      }
    }, error = function(e) {
      list(success = FALSE, error = e$message)
    })

    session$sendCustomMessage("__ai_action_result__", result)
  })

  # Available actions query
  observeEvent(session$input$`__ai_get_actions__`, {
    actionList <- lapply(names(actions), function(name) {
      list(
        id = name,
        name = name,
        description = attr(actions[[name]], "description") %||% "",
        category = attr(actions[[name]], "category") %||% "custom",
        parameters = attr(actions[[name]], "parameters") %||% list(),
        requiresConfirmation = attr(actions[[name]], "confirm") %||% FALSE
      )
    })
    session$sendCustomMessage("__ai_available_actions__", actionList)
  })
}
```

---

## Testing Adapters

```typescript
// adapter.test.ts

describe('ShinyAdapter', () => {
  describe('introspection', () => {
    it('discovers input components', async () => {
      const adapter = new ShinyAdapter();
      const components = await adapter.getComponents();

      expect(components.some(c => c.type === 'input')).toBe(true);
    });

    it('discovers output components', async () => {
      const adapter = new ShinyAdapter();
      const components = await adapter.getComponents();

      expect(components.some(c => c.type === 'chart' || c.type === 'table')).toBe(true);
    });
  });

  describe('navigation', () => {
    it('finds navigation nodes', async () => {
      const adapter = new ShinyAdapter();
      const nodes = await adapter.getNavigationStructure();

      expect(nodes.length).toBeGreaterThan(0);
    });

    it('searches navigation by keyword', async () => {
      const adapter = new ShinyAdapter();
      const matches = await adapter.searchNavigation('settings');

      expect(matches[0]?.score).toBeGreaterThan(0);
    });
  });

  describe('highlighting', () => {
    it('creates highlight overlay', async () => {
      const adapter = new ShinyAdapter();
      await adapter.highlightElement('#my-input');

      expect(document.querySelector('.ai-highlight')).toBeTruthy();
    });

    it('removes highlights on clear', async () => {
      const adapter = new ShinyAdapter();
      await adapter.highlightElement('#my-input');
      await adapter.clearHighlights();

      expect(document.querySelector('.ai-highlight')).toBeFalsy();
    });
  });
});
```

---

## Future Platform Adapters

### pyshiny Adapter Skeleton

```typescript
class PyShinyAdapter implements DashboardBridge {
  // pyshiny uses a similar reactive model to R Shiny
  // Main differences:
  // - Input/output bindings are in Python, not R
  // - Session communication uses same websocket patterns
  // - DOM structure may differ based on UI components used

  async introspect(): Promise<DashboardState> {
    // pyshiny exposes similar binding information
    // Implementation mirrors ShinyAdapter with pyshiny-specific selectors
  }
}
```

### Streamlit Adapter Skeleton

```typescript
class StreamlitAdapter implements DashboardBridge {
  // Streamlit has different architecture:
  // - Components are rendered server-side
  // - State managed via st.session_state
  // - Custom components for bidirectional communication

  async introspect(): Promise<DashboardState> {
    // Query Streamlit's internal state
    // May require custom Streamlit component for deep integration
  }
}
```

---

## CSS Styles for Highlights

```css
/* ai-assistant.css */

@keyframes ai-pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.02);
  }
}

@keyframes ai-spotlight {
  0% {
    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
  }
  70% {
    box-shadow: 0 0 0 20px rgba(59, 130, 246, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
  }
}

.ai-highlight {
  position: absolute;
  pointer-events: none;
  z-index: 10000;
  transition: all 0.3s ease;
}

.ai-highlight--pulse {
  animation: ai-pulse 1.5s ease-in-out infinite;
}

.ai-highlight--spotlight {
  animation: ai-spotlight 2s infinite;
}

.ai-highlight--outline {
  border-width: 3px;
  border-style: dashed;
}

.ai-highlight--arrow::after {
  content: '';
  position: absolute;
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 15px solid var(--highlight-color, #3b82f6);
  bottom: -18px;
  left: 50%;
  transform: translateX(-50%);
}

.ai-highlight__label {
  position: absolute;
  top: -28px;
  left: 0;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
```
