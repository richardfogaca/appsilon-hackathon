/**
 * Widget Types
 *
 * Type definitions for the Chat Widget.
 */

/**
 * Widget position on screen
 */
export type WidgetPosition = 'bottom-right' | 'bottom-left';

/**
 * Widget theme
 */
export type WidgetTheme = 'light' | 'dark' | 'auto';

/**
 * Widget feature flags
 */
export interface WidgetFeatures {
  navigation?: boolean;
  highlighting?: boolean;
  actions?: boolean;
  dataQueries?: boolean;
}

/**
 * Widget configuration
 */
export interface WidgetConfig {
  apiUrl: string;
  position?: WidgetPosition;
  theme?: WidgetTheme;
  features?: WidgetFeatures;
  sessionId?: string;
}

/**
 * Message role
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * Message in conversation
 */
export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  toolCalls?: ToolCallEvent[];
}

/**
 * Token usage information
 */
export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
}

/**
 * SSE Event: text-delta
 */
export interface TextDeltaEvent {
  type: 'text-delta';
  textDelta: string;
}

/**
 * SSE Event: tool-call
 */
export interface ToolCallEvent {
  type: 'tool-call';
  toolCallId: string;
  toolName: string;
  args: Record<string, unknown>;
}

/**
 * SSE Event: tool-result
 */
export interface ToolResultEvent {
  type: 'tool-result';
  toolCallId: string;
  result: unknown;
}

/**
 * SSE Event: finish
 */
export interface FinishEvent {
  type: 'finish';
  finishReason: string;
  usage?: TokenUsage;
}

/**
 * SSE Event: error
 */
export interface ErrorEvent {
  type: 'error';
  error: {
    code: string;
    message: string;
    retryAfter?: number;
  };
}

/**
 * Tour action - visual action for a tour step
 */
export interface TourAction {
  type: 'navigate' | 'highlight' | 'scroll' | 'clearHighlights';
  params: {
    path?: string;
    selector?: string;
    highlightType?: 'pulse' | 'spotlight' | 'arrow' | 'outline' | 'tooltip';
    label?: string;
    duration?: number;
  };
}

/**
 * Tour step - one step in a guided tour
 */
export interface TourStep {
  stepNumber: number;
  sectionName: string;
  narration: string;
  actions: TourAction[];
}

/**
 * Tour plan - complete guided tour
 */
export interface TourPlan {
  title: string;
  totalSteps: number;
  steps: TourStep[];
}

/**
 * SSE Event: tour-plan
 */
export interface TourPlanEvent {
  type: 'tour-plan';
  plan: TourPlan;
}

/**
 * All SSE event types
 */
export type SSEEvent =
  | TextDeltaEvent
  | ToolCallEvent
  | ToolResultEvent
  | FinishEvent
  | ErrorEvent
  | TourPlanEvent;

/**
 * Tool execution result
 */
export interface ToolResult {
  toolCallId: string;
  success: boolean;
  result?: unknown;
  error?: string;
}

/**
 * Chat state
 */
export interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  error: ErrorEvent | null;
  pendingToolCalls: ToolCallEvent[];
}

/**
 * Component descriptor from bridge
 */
export interface ComponentDescriptor {
  id: string;
  type: string;
  subtype?: string;
  label?: string;
  description?: string;
  selector: string;
  page?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Filter state from bridge
 */
export interface FilterState {
  id: string;
  value?: unknown;
  label?: string;
}

/**
 * Dashboard context for API requests
 */
export interface DashboardContext {
  currentPath: string;
  availableComponents?: ComponentDescriptor[];
  visibleComponents?: ComponentDescriptor[];
  activeFilters?: Record<string, unknown>;
  availableActions?: unknown[];
  dataSchema?: { sources?: unknown[] };
  dataSamples?: Record<string, unknown[]>;
  manifestId?: string;
  user?: { id: string; role?: string };
}

/**
 * API request message
 */
export interface APIMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_call_id?: string;
}

/**
 * Chat API request body
 */
export interface ChatRequest {
  messages: APIMessage[];
  dashboardContext: DashboardContext;
  config?: {
    temperature?: number;
    maxTokens?: number;
  };
}

/**
 * Tool result API request body
 */
export interface ToolResultRequest {
  toolCallId: string;
  result: unknown;
}

/**
 * Image attachment for messages
 */
export interface ImageAttachment {
  base64: string;
  mimeType: string;
}

/**
 * Pending image in input area (before send)
 */
export interface PendingImage {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

/**
 * Message content with optional image
 */
export interface MessageContent {
  text: string;
  image?: ImageAttachment;
}

/**
 * Text content part for API messages
 */
export interface TextContentPart {
  type: 'text';
  text: string;
}

/**
 * Image content part for API messages (OpenAI format)
 */
export interface ImageContentPart {
  type: 'image_url';
  image_url: { url: string };
}

/**
 * Content parts for multimodal messages
 */
export type MessageContentPart = TextContentPart | ImageContentPart;

/**
 * Dashboard action for quick actions
 */
export interface DashboardAction {
  type: string;
  params: Record<string, unknown>;
  targetComponent?: string;
}

/**
 * Action result from bridge execution
 */
export interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
  data?: unknown;
}

/**
 * Quick action category
 */
export type QuickActionCategory =
  | 'create'
  | 'update'
  | 'delete'
  | 'navigate'
  | 'configure';

/**
 * Quick action for the QuickActionsBar
 */
export interface QuickAction {
  id: string;
  name: string;
  icon?: string;
  category: QuickActionCategory;
  dashboardAction: DashboardAction;
  isEnabled: boolean;
  priority: number;
}
