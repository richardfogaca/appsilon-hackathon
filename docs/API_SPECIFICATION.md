# API Specification

This document specifies the API contract between the AI Assistant Widget (React) and the Backend Server (Next.js + Mastra).

---

## Overview

The API uses a streaming protocol compatible with the Vercel AI SDK. All communication happens over HTTP with Server-Sent Events (SSE) for streaming responses.

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   Chat Widget   │  HTTP   │   Next.js API   │         │  Mastra Agents  │
│    (React)      │ ──────▶ │    /api/chat    │ ──────▶ │                 │
│                 │ ◀────── │                 │ ◀────── │                 │
│                 │   SSE   │                 │         │                 │
└─────────────────┘         └─────────────────┘         └─────────────────┘
        │                                                        │
        │                    Tool Execution                      │
        │ ◀───────────────────────────────────────────────────── │
        │ (via SSE tool-call events)                             │
        ▼                                                        │
┌─────────────────┐                                              │
│ Dashboard Bridge│                                              │
│    (Shiny)      │ ─────────────────────────────────────────────┘
└─────────────────┘         (tool-result sent back)
```

---

## Endpoints

### POST /api/chat

Main chat endpoint. Handles all user messages and streams AI responses.

#### Request

```http
POST /api/chat HTTP/1.1
Content-Type: application/json
Accept: text/event-stream
X-Session-Id: <session-id>
Authorization: Bearer <token>  (optional)

{
  "messages": [...],
  "dashboardContext": {...},
  "config": {...}
}
```

#### Request Body Schema

```typescript
interface ChatRequest {
  /**
   * Conversation messages following OpenAI format
   */
  messages: Message[];

  /**
   * Current dashboard state for context
   */
  dashboardContext: DashboardContext;

  /**
   * Optional configuration overrides
   */
  config?: ChatConfig;
}

interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;

  /**
   * For tool messages, the tool call ID this responds to
   */
  tool_call_id?: string;

  /**
   * For assistant messages with tool calls
   */
  tool_calls?: ToolCall[];
}

interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;  // JSON string
  };
}

interface DashboardContext {
  /**
   * Current page/route in the dashboard
   */
  currentPage: string;

  /**
   * Components visible in current view
   */
  visibleComponents: ComponentDescriptor[];

  /**
   * Currently active filters and their values
   */
  activeFilters: FilterState[];

  /**
   * Available actions (Level 2+)
   */
  availableActions?: ActionDescriptor[];

  /**
   * Data schema (Level 3)
   */
  dataSchema?: DataSchema;

  /**
   * Dashboard manifest ID if using enhanced mode
   */
  manifestId?: string;

  /**
   * User information if authenticated
   */
  user?: {
    id: string;
    role?: string;
  };
}

interface ComponentDescriptor {
  id: string;
  type: 'chart' | 'table' | 'filter' | 'input' | 'button' | 'text' | 'container' | 'navigation' | 'unknown';
  subtype?: string;
  label?: string;
  description?: string;
  selector: string;
  page?: string;
  metadata?: Record<string, unknown>;
}

interface FilterState {
  id: string;
  value: unknown;
  label?: string;
}

interface ChatConfig {
  /**
   * Override default model
   */
  model?: string;

  /**
   * Temperature for response generation
   */
  temperature?: number;

  /**
   * Maximum tokens in response
   */
  maxTokens?: number;

  /**
   * Feature flags
   */
  features?: {
    navigation?: boolean;
    highlighting?: boolean;
    actions?: boolean;
    dataQueries?: boolean;
  };
}
```

#### Response

The response is a Server-Sent Events stream following the Vercel AI SDK data stream protocol.

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
X-Session-Id: <session-id>
```

#### Stream Events

Each line in the stream follows the format:
```
data: <json-object>\n\n
```

##### Text Delta Event

Streaming text content to display:

```json
{
  "type": "text-delta",
  "textDelta": "Hello! I can help you "
}
```

##### Tool Call Event

Agent wants to execute a tool (requires client execution):

```json
{
  "type": "tool-call",
  "toolCallId": "call_abc123",
  "toolName": "highlightElement",
  "args": {
    "selector": "#revenue-chart",
    "style": "pulse",
    "duration": 3000,
    "label": "Revenue Chart"
  }
}
```

##### Tool Result Event

Result of a tool execution (sent by client back to server, or by server for server-side tools):

```json
{
  "type": "tool-result",
  "toolCallId": "call_abc123",
  "result": {
    "success": true,
    "message": "Element highlighted"
  }
}
```

##### Finish Event

Stream completion:

```json
{
  "type": "finish",
  "finishReason": "stop",
  "usage": {
    "promptTokens": 150,
    "completionTokens": 89
  }
}
```

##### Error Event

Error occurred during processing:

```json
{
  "type": "error",
  "error": {
    "code": "rate_limit_exceeded",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 30
  }
}
```

---

## Tool Definitions

The following tools are available to agents and may require client-side execution.

### Client-Side Tools (Execute via Bridge)

These tools are sent as `tool-call` events and require the widget to execute them via the Dashboard Bridge.

#### highlightElement

Highlights a UI element in the dashboard.

```typescript
interface HighlightElementArgs {
  selector: string;          // CSS selector
  style?: 'pulse' | 'outline' | 'spotlight' | 'arrow';
  color?: string;            // Hex color
  duration?: number;         // ms, 0 = persistent
  label?: string;            // Label to show
}

interface HighlightElementResult {
  success: boolean;
  message?: string;
  error?: string;
}
```

#### navigateTo

Navigates to a page/tab in the dashboard.

```typescript
interface NavigateToArgs {
  path: string;              // Target path or tab ID
}

interface NavigateToResult {
  success: boolean;
  newPath?: string;
  error?: string;
}
```

#### scrollToElement

Scrolls viewport to an element.

```typescript
interface ScrollToElementArgs {
  selector: string;
}

interface ScrollToElementResult {
  success: boolean;
}
```

#### executeAction

Executes a dashboard action (Level 2+).

```typescript
interface ExecuteActionArgs {
  actionType: string;
  params: Record<string, unknown>;
  targetComponent?: string;
}

interface ExecuteActionResult {
  success: boolean;
  message?: string;
  error?: string;
  createdId?: string;
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
}
```

#### queryData

Queries dashboard data (Level 3).

```typescript
interface QueryDataArgs {
  source: string;
  select: string[];
  filters?: QueryFilter[];
  groupBy?: string[];
  orderBy?: QueryOrderBy[];
  limit?: number;
  aggregations?: QueryAggregation[];
}

interface QueryDataResult {
  data: Record<string, unknown>[];
  totalCount?: number;
  error?: string;
}
```

### Server-Side Tools

These tools are executed server-side and results are streamed back.

#### getNavigationTree

Returns dashboard navigation structure.

#### getComponentMetadata

Returns metadata about a specific component.

#### getDataSchema

Returns available data sources and fields.

---

## Client Tool Execution Protocol

When the server needs to execute a client-side tool:

### 1. Server sends tool-call event

```json
{
  "type": "tool-call",
  "toolCallId": "call_xyz789",
  "toolName": "highlightElement",
  "args": {"selector": "#my-chart", "style": "pulse"}
}
```

### 2. Client executes via Bridge

```typescript
// Widget receives tool-call event
onToolCall(event) {
  const { toolCallId, toolName, args } = event;

  // Execute via bridge
  const result = await bridge[toolName](args);

  // Send result back
  sendToolResult(toolCallId, result);
}
```

### 3. Client sends tool-result

The client sends the result back to the server by making a follow-up request or via a dedicated endpoint:

```http
POST /api/chat/tool-result HTTP/1.1
Content-Type: application/json
X-Session-Id: <session-id>

{
  "toolCallId": "call_xyz789",
  "result": {
    "success": true,
    "message": "Element highlighted"
  }
}
```

### 4. Server continues generation

The server receives the tool result and continues generating the response.

---

## Error Handling

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success (even for streams, errors come as events) |
| 400 | Bad request (invalid JSON, missing required fields) |
| 401 | Unauthorized (invalid or missing token) |
| 429 | Rate limited |
| 500 | Server error |

### Error Response Format (non-streaming)

```json
{
  "error": {
    "code": "invalid_request",
    "message": "The 'messages' field is required",
    "details": {
      "field": "messages"
    }
  }
}
```

### Error Codes

| Code | Description |
|------|-------------|
| `invalid_request` | Malformed request body |
| `unauthorized` | Authentication required or invalid |
| `rate_limit_exceeded` | Too many requests |
| `context_too_long` | Dashboard context exceeds limits |
| `model_error` | LLM provider error |
| `tool_execution_failed` | Client tool execution failed |
| `timeout` | Request or tool execution timed out |

---

## Rate Limiting

Rate limits are applied per session:

| Limit | Value |
|-------|-------|
| Requests per minute | 20 |
| Tokens per minute | 10,000 |
| Concurrent streams | 1 |

Rate limit headers are included in responses:

```http
X-RateLimit-Limit: 20
X-RateLimit-Remaining: 15
X-RateLimit-Reset: 1703001200
```

---

## Session Management

### Session ID

- Generated client-side using `crypto.randomUUID()`
- Passed via `X-Session-Id` header
- Used for rate limiting and context continuity
- Not persisted across page refreshes (per user decision)

### Session Lifecycle

```
1. Widget initializes
2. Generate session ID: crypto.randomUUID()
3. Include in all requests: X-Session-Id header
4. Server maintains conversation state per session
5. Session expires after 30 minutes of inactivity
```

---

## OpenAPI Schema

```yaml
openapi: 3.1.0
info:
  title: Shiny AI Assistant API
  version: 1.0.0
  description: API for the Shiny Dashboard AI Assistant widget

servers:
  - url: /api
    description: Local API

paths:
  /chat:
    post:
      summary: Send a chat message
      operationId: chat
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ChatRequest'
      responses:
        '200':
          description: Streaming response
          content:
            text/event-stream:
              schema:
                type: string
        '400':
          $ref: '#/components/responses/BadRequest'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '429':
          $ref: '#/components/responses/RateLimited'

  /chat/tool-result:
    post:
      summary: Send tool execution result
      operationId: toolResult
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ToolResultRequest'
      responses:
        '200':
          description: Result accepted
        '400':
          $ref: '#/components/responses/BadRequest'

components:
  schemas:
    ChatRequest:
      type: object
      required:
        - messages
        - dashboardContext
      properties:
        messages:
          type: array
          items:
            $ref: '#/components/schemas/Message'
        dashboardContext:
          $ref: '#/components/schemas/DashboardContext'
        config:
          $ref: '#/components/schemas/ChatConfig'

    Message:
      type: object
      required:
        - role
        - content
      properties:
        role:
          type: string
          enum: [user, assistant, system, tool]
        content:
          type: string
        tool_call_id:
          type: string
        tool_calls:
          type: array
          items:
            $ref: '#/components/schemas/ToolCall'

    ToolCall:
      type: object
      required:
        - id
        - type
        - function
      properties:
        id:
          type: string
        type:
          type: string
          enum: [function]
        function:
          type: object
          properties:
            name:
              type: string
            arguments:
              type: string

    DashboardContext:
      type: object
      required:
        - currentPage
        - visibleComponents
        - activeFilters
      properties:
        currentPage:
          type: string
        visibleComponents:
          type: array
          items:
            $ref: '#/components/schemas/ComponentDescriptor'
        activeFilters:
          type: array
          items:
            $ref: '#/components/schemas/FilterState'
        availableActions:
          type: array
          items:
            $ref: '#/components/schemas/ActionDescriptor'
        dataSchema:
          $ref: '#/components/schemas/DataSchema'
        manifestId:
          type: string
        user:
          type: object
          properties:
            id:
              type: string
            role:
              type: string

    ComponentDescriptor:
      type: object
      required:
        - id
        - type
        - selector
      properties:
        id:
          type: string
        type:
          type: string
          enum: [chart, table, filter, input, button, text, container, navigation, unknown]
        subtype:
          type: string
        label:
          type: string
        description:
          type: string
        selector:
          type: string
        page:
          type: string
        metadata:
          type: object

    FilterState:
      type: object
      required:
        - id
        - value
      properties:
        id:
          type: string
        value: {}
        label:
          type: string

    ActionDescriptor:
      type: object
      required:
        - id
        - name
        - description
      properties:
        id:
          type: string
        name:
          type: string
        description:
          type: string
        category:
          type: string
          enum: [create, update, delete, navigate, configure]
        parameters:
          type: array
          items:
            type: object
        requiresConfirmation:
          type: boolean

    DataSchema:
      type: object
      properties:
        sources:
          type: array
          items:
            type: object

    ChatConfig:
      type: object
      properties:
        model:
          type: string
        temperature:
          type: number
        maxTokens:
          type: integer
        features:
          type: object
          properties:
            navigation:
              type: boolean
            highlighting:
              type: boolean
            actions:
              type: boolean
            dataQueries:
              type: boolean

    ToolResultRequest:
      type: object
      required:
        - toolCallId
        - result
      properties:
        toolCallId:
          type: string
        result:
          type: object

    Error:
      type: object
      required:
        - code
        - message
      properties:
        code:
          type: string
        message:
          type: string
        details:
          type: object
        retryAfter:
          type: integer

  responses:
    BadRequest:
      description: Bad request
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                $ref: '#/components/schemas/Error'
    Unauthorized:
      description: Unauthorized
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                $ref: '#/components/schemas/Error'
    RateLimited:
      description: Rate limited
      content:
        application/json:
          schema:
            type: object
            properties:
              error:
                $ref: '#/components/schemas/Error'

  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer

security:
  - {}  # Optional auth
  - bearerAuth: []
```

---

## Example Requests

### Simple Question

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -H "X-Session-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{
    "messages": [
      {"role": "user", "content": "What does the revenue chart show?"}
    ],
    "dashboardContext": {
      "currentPage": "/dashboard",
      "visibleComponents": [
        {"id": "revenue-chart", "type": "chart", "subtype": "line", "label": "Monthly Revenue", "selector": "#revenue-chart"}
      ],
      "activeFilters": []
    }
  }'
```

### Navigation Request

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -H "X-Session-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{
    "messages": [
      {"role": "user", "content": "Take me to the regional analysis page"}
    ],
    "dashboardContext": {
      "currentPage": "/",
      "visibleComponents": [],
      "activeFilters": []
    }
  }'
```

### Action Request (Level 2)

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -H "X-Session-Id: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{
    "messages": [
      {"role": "user", "content": "Create a bar chart of sales by region"}
    ],
    "dashboardContext": {
      "currentPage": "/dashboard",
      "visibleComponents": [],
      "activeFilters": [],
      "availableActions": [
        {
          "id": "create_chart",
          "name": "Create Chart",
          "description": "Create a new visualization",
          "parameters": [
            {"name": "chart_type", "type": "enum", "values": ["bar", "line", "pie"], "required": true}
          ]
        }
      ],
      "dataSchema": {
        "sources": [
          {
            "id": "sales",
            "fields": [
              {"name": "region", "type": "string"},
              {"name": "amount", "type": "number"}
            ]
          }
        ]
      }
    }
  }'
```
