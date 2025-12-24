/**
 * Widget
 *
 * Main AI Assistant widget component that combines all pieces.
 */

import React, { useState, useCallback } from 'react';
import clsx from 'clsx';
import { useChat } from '../hooks/useChat';
import { useBridge } from '../providers/BridgeProvider';
import { FloatingButton } from './FloatingButton';
import { ChatPanel } from './ChatPanel';
import { MessageList } from './MessageList';
import { InputArea } from './InputArea';
import { ErrorDisplay } from './ErrorDisplay';
import type { WidgetPosition, WidgetTheme, DashboardContext } from '../lib/types';

export interface WidgetProps {
  apiUrl: string;
  position?: WidgetPosition;
  theme?: WidgetTheme;
  title?: string;
  className?: string;
}

/**
 * AI Assistant Widget - floating chat interface for dashboards.
 *
 * @example
 * ```tsx
 * import { AIAssistantWidget, WidgetProvider } from '@shiny-ai/widget';
 * import '@shiny-ai/widget/styles.css';
 *
 * function App() {
 *   return (
 *     <WidgetProvider>
 *       <AIAssistantWidget
 *         apiUrl="/api/chat"
 *         position="bottom-right"
 *         theme="auto"
 *       />
 *     </WidgetProvider>
 *   );
 * }
 * ```
 */
export function Widget({
  apiUrl,
  position = 'bottom-right',
  theme = 'auto',
  title = 'AI Assistant',
  className,
}: WidgetProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const { bridge } = useBridge();

  // Get dashboard context for API requests
  const getDashboardContext = useCallback(async (): Promise<DashboardContext> => {
    console.log('[Widget] getDashboardContext called, bridge:', Boolean(bridge));
    if (!bridge) {
      return { currentPath: '/' };
    }

    try {
      console.log('[Widget] Getting context from bridge...');
      const context = await bridge.getCurrentContext();
      console.log('[Widget] Bridge context:', context);

      const dashboardContext: DashboardContext = {
        currentPath: bridge.getCurrentPath(),
        visibleComponents: context.visibleComponents,
        activeFilters: Object.fromEntries(
          context.activeFilters.map((f) => [f.id, f.value])
        ),
      };

      // Level 2+: Add available actions
      console.log('[Widget] supportsActions:', bridge.supportsActions());
      if (bridge.supportsActions()) {
        const actions = await bridge.getAvailableActions();
        console.log('[Widget] Available actions:', actions);
        dashboardContext.availableActions = actions;
      }

      // Level 3+: Add data schema
      if (bridge.supportsDataQueries()) {
        const dataSchema = await bridge.getDataSchema();
        dashboardContext.dataSchema = dataSchema;
      }

      console.log('[Widget] Final dashboardContext:', dashboardContext);
      return dashboardContext;
    } catch (error) {
      console.error('[Widget] Error getting context:', error);
      return { currentPath: bridge.getCurrentPath() };
    }
  }, [bridge]);

  const {
    messages,
    isStreaming,
    streamingContent,
    error,
    sendMessage,
  } = useChat({
    apiUrl,
    bridge: bridge ?? undefined,
    getDashboardContext,
  });

  const handleToggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSend = useCallback(
    (content: string) => {
      sendMessage(content);
    },
    [sendMessage]
  );

  const handleRetry = useCallback(() => {
    // Retry last message if there was an error
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMessage) {
      sendMessage(lastUserMessage.content);
    }
  }, [messages, sendMessage]);

  // Convert messages to display format
  const displayMessages = messages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  return (
    <div
      className={clsx(
        'shiny-ai-widget',
        theme === 'dark' && 'dark',
        theme === 'auto' && 'shiny-ai-widget-auto-theme',
        className
      )}
      data-position={position}
    >
      <FloatingButton
        isOpen={isOpen}
        onClick={handleToggle}
        position={position}
      />

      <ChatPanel
        isOpen={isOpen}
        onClose={handleClose}
        position={position}
        title={title}
      >
        <MessageList
          messages={displayMessages}
          streamingContent={streamingContent}
          isStreaming={isStreaming}
        />

        {error && (
          <div className="px-4 pb-2">
            <ErrorDisplay message={error} onRetry={handleRetry} />
          </div>
        )}

        <InputArea
          onSend={handleSend}
          disabled={isStreaming}
          transcribeUrl={apiUrl.replace('/chat', '/transcribe')}
        />
      </ChatPanel>
    </div>
  );
}
