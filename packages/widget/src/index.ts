/**
 * @shiny-ai/widget
 *
 * React-based floating chat widget for Shiny AI Assistant.
 */

// Main widget
export { Widget as AIAssistantWidget } from './components';

// Components
export {
  Widget,
  FloatingButton,
  ChatPanel,
  MessageList,
  MessageItem,
  InputArea,
  ToolCallIndicator,
  ErrorDisplay,
} from './components';

// Providers
export { WidgetProvider } from './providers/WidgetProvider';
export { BridgeProvider, useBridge } from './providers/BridgeProvider';

// Hooks
export { useChat } from './hooks/useChat';
export { useSession } from './hooks/useSession';
export { useSSEStream } from './hooks/useSSEStream';
export { useToolExecution } from './hooks/useToolExecution';

// Lib
export { createChatApiClient } from './lib/api-client';
export { parseSSEEvent, parseSSELine } from './lib/sse-parser';
export { initBridge, isBridgeAvailable } from './lib/bridge-init';
export { executeToolCall, ToolExecutor } from './lib/tool-executor';

// Types
export type {
  WidgetConfig,
  WidgetTheme,
  WidgetPosition,
  Message,
  SSEEvent,
  ToolCallEvent,
  ToolResult,
} from './lib/types';

// Component props types
export type {
  WidgetProps,
  FloatingButtonProps,
  ChatPanelProps,
  MessageListProps,
  MessageItemProps,
  InputAreaProps,
  ToolCallIndicatorProps,
  ErrorDisplayProps,
} from './components';

// Styles
import './styles/widget.css';
