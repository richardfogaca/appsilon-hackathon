/**
 * API Types
 *
 * Request/Response types for the Backend API.
 */

// Re-export bridge types for convenience
export type {
  ActionResult,
  DashboardContext as BridgeDashboardContext,
} from '@shiny-ai/bridge';

/**
 * Data schema from client (lenient version for API input)
 */
export interface DataSchema {
  sources?: unknown[];
}

/**
 * Component descriptor from client
 * Subset of bridge's ComponentDescriptor, only what the API needs
 */
export interface ComponentDescriptor {
  id: string;
  type:
    | 'chart'
    | 'table'
    | 'filter'
    | 'input'
    | 'button'
    | 'text'
    | 'container'
    | 'navigation'
    | 'unknown';
  subtype?: string;
  label?: string;
  description?: string;
  selector: string;
  page?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Action descriptor from client
 * More lenient than bridge's ActionDescriptor - API accepts optional fields
 */
export interface ActionDescriptor {
  id: string;
  name: string;
  description?: string;
  category?: string;
  parameters?: unknown[];
  requiresConfirmation?: boolean;
  requiredLevel?: string;
}

/**
 * Content part for multimodal messages
 */
export interface TextContentPart {
  type: 'text';
  text: string;
}

export interface ImageContentPart {
  type: 'image_url';
  image_url: { url: string };
}

export type MessageContentPart = TextContentPart | ImageContentPart;

/**
 * Message in conversation history
 * Content can be a string or array of parts for multimodal messages
 */
export interface Message {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string | MessageContentPart[];
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

/**
 * Extract text content from message (handles both string and array format)
 */
export function extractTextContent(content: string | MessageContentPart[]): string {
  if (typeof content === 'string') {
    return content;
  }
  // Extract text from multimodal content
  return content
    .filter((part): part is TextContentPart => part.type === 'text')
    .map((part) => part.text)
    .join('\n');
}

/**
 * Tool call from assistant
 */
export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

/**
 * Filter state in dashboard context
 */
export interface FilterState {
  id: string;
  value?: unknown;
  label?: string;
}

/**
 * Normalized filter state with value always present
 */
export interface NormalizedFilterState {
  id: string;
  value?: unknown;
  label?: string;
}

/**
 * Dashboard context from client
 */
export interface DashboardContext {
  currentPage: string;
  visibleComponents: ComponentDescriptor[];
  activeFilters: FilterState[];
  availableActions?: ActionDescriptor[];
  dataSchema?: DataSchema;
  dataSamples?: Record<string, unknown[]>;
  manifestId?: string;
  user?: {
    id: string;
    role?: string;
  };
  /** Indicates if the user attached an image to their message */
  userAttachedImage?: boolean;
}

/**
 * Chat configuration options
 */
export interface ChatConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  features?: {
    navigation?: boolean;
    highlighting?: boolean;
    actions?: boolean;
    dataQueries?: boolean;
  };
}

/**
 * Chat request body
 */
export interface ChatRequest {
  messages: Message[];
  dashboardContext: DashboardContext;
  config?: ChatConfig;
}

/**
 * Tool result request body
 */
export interface ToolResultRequest {
  toolCallId: string;
  result: unknown;
}

/**
 * Token usage information
 */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
}

/**
 * SSE Event Types
 */
export interface TextDeltaEvent {
  type: 'text-delta';
  textDelta: string;
}

export interface ToolCallEvent {
  type: 'tool-call';
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

export interface ToolResultEvent {
  type: 'tool-result';
  toolCallId: string;
  result: unknown;
}

export interface FinishEvent {
  type: 'finish';
  finishReason: string;
  usage?: TokenUsage;
}

export interface ErrorEvent {
  type: 'error';
  error: {
    code: string;
    message: string;
    retryAfter?: number;
  };
}

/**
 * Tour plan event - sent when a tour is generated
 */
export interface TourPlanEvent {
  type: 'tour-plan';
  plan: {
    title: string;
    totalSteps: number;
    steps: Array<{
      stepNumber: number;
      sectionName: string;
      narration: string;
      actions: Array<{
        type: 'navigate' | 'highlight' | 'scroll' | 'clearHighlights';
        params: {
          path?: string;
          selector?: string;
          highlightType?: string;
          label?: string;
          duration?: number;
        };
      }>;
    }>;
  };
}

export type SSEEvent =
  | TextDeltaEvent
  | ToolCallEvent
  | ToolResultEvent
  | FinishEvent
  | ErrorEvent
  | TourPlanEvent;

/**
 * Error codes
 */
export type ErrorCode =
  | 'invalid_request'
  | 'unauthorized'
  | 'rate_limit_exceeded'
  | 'context_too_long'
  | 'model_error'
  | 'tool_execution_failed'
  | 'timeout'
  | 'agent_not_found'
  | 'no_active_stream'
  | 'unknown_tool_call'
  | 'missing_session'
  | 'internal_error';

/**
 * API error response
 */
export interface APIErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}
