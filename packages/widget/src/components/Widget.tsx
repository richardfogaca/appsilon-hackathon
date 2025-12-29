/**
 * Widget
 *
 * Main AI Assistant widget component that combines all pieces.
 */

import React, { useState, useCallback, useEffect, useRef } from 'react';
import clsx from 'clsx';
import { useChat } from '../hooks/useChat';
import { useTour } from '../hooks/useTour';
import { useQuickActions } from '../hooks/useQuickActions';
import { useBridge } from '../providers/BridgeProvider';
import { FloatingButton } from './FloatingButton';
import { ChatPanel } from './ChatPanel';
import { MessageList } from './MessageList';
import { InputArea } from './InputArea';
import { ErrorDisplay } from './ErrorDisplay';
import { TourOverlay } from './TourOverlay';
import { QuickActionsBar } from './QuickActionsBar';
import type { WidgetPosition, WidgetTheme, DashboardContext, MessageContent, TourPlan, QuickAction } from '../lib/types';

const VOICE_MODE_STORAGE_KEY = 'shiny-ai-voice-mode';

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

  // Voice mode state (persisted to localStorage)
  const [voiceModeEnabled, setVoiceModeEnabled] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(VOICE_MODE_STORAGE_KEY) === 'true';
  });

  const handleVoiceModeToggle = useCallback((enabled: boolean) => {
    setVoiceModeEnabled(enabled);
    localStorage.setItem(VOICE_MODE_STORAGE_KEY, String(enabled));
  }, []);

  // TTS endpoint URL
  const speakUrl = apiUrl.replace('/chat', '/speak');

  // Tour hook
  const tour = useTour({
    speakUrl,
    stepDelay: 1000,
    voice: 'nova',
    voiceModeEnabled,
  });

  // Handle tour plan from API
  const handleTourPlan = useCallback((plan: TourPlan) => {
    tour.startTour(plan);
  }, [tour]);

  // Quick actions hook
  const {
    actions: quickActions,
    isLoading: isQuickActionsLoading,
    isExecuting: isQuickActionExecuting,
    executingActionId,
    executeAction: executeQuickAction,
  } = useQuickActions();


  // Track last message count to detect new messages
  const lastMessageCountRef = useRef(0);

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
    addLocalMessage,
    updateMessageAudio,
  } = useChat({
    apiUrl,
    bridge: bridge ?? undefined,
    getDashboardContext,
    onTourPlan: handleTourPlan,
  });

  // Generate user-friendly message for quick action
  const getQuickActionMessage = useCallback((action: QuickAction): string => {
    const { type, params } = action.dashboardAction;
    switch (type) {
      case 'set_date_range':
        return `Set the date range to ${params.start} - ${params.end}`;
      case 'set_filter':
        return `Filter by ${params.filterId?.toString().replace(/_/g, ' ').replace('filter', '').trim()}: ${params.value}`;
      case 'reset_filters':
        return 'Reset all filters to default';
      case 'navigate_to':
        return `Navigate to the ${params.target} page`;
      default:
        return `Execute action: ${action.name}`;
    }
  }, []);

  // Handle quick action click
  const handleQuickAction = useCallback(
    async (action: QuickAction) => {
      const result = await executeQuickAction(action);
      if (result.success) {
        // For export_csv, trigger the download from JavaScript
        if (action.dashboardAction.type === 'export_csv') {
          // Find the download button and trigger download via iframe
          const downloadBtn = document.getElementById('export_filtered_csv') as HTMLAnchorElement;
          if (downloadBtn && downloadBtn.href) {
            console.log('[Widget] Triggering download:', downloadBtn.href);
            // Use iframe to trigger download without navigating away
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = downloadBtn.href;
            document.body.appendChild(iframe);
            // Clean up iframe after download starts
            setTimeout(() => iframe.remove(), 5000);
            // Show feedback message
            addLocalMessage('✓ CSV export started. Check your downloads folder.');
          } else {
            console.warn('[Widget] Download button not found');
            addLocalMessage('Could not find the export button. Please use the Export CSV button in the sidebar.');
          }
          return;
        }
        // Send feedback message to chat for other actions
        const message = getQuickActionMessage(action);
        sendMessage({ text: `[Quick Action] ${message}` });
      } else if (result.error) {
        console.error('[Widget] Quick action failed:', result.error);
      }
    },
    [executeQuickAction, getQuickActionMessage, sendMessage, addLocalMessage]
  );

  // Derive speaking state from messages (any message is playing audio)
  const isSpeaking = messages.some((m) => m.audioState === 'playing');

  // Trigger TTS when a new assistant message is added (streaming complete)
  useEffect(() => {
    const currentCount = messages.length;
    const lastCount = lastMessageCountRef.current;

    // Check if a new message was added
    if (currentCount > lastCount && !isStreaming) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage?.role === 'assistant' && voiceModeEnabled) {
        const messageId = lastMessage.id;

        // Set state to 'generating' immediately
        updateMessageAudio(messageId, 'generating');

        // Fetch TTS audio
        fetch(speakUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: lastMessage.content, voice: 'nova' }),
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`TTS failed: ${response.status}`);
            }
            const blob = await response.blob();
            const audioUrl = URL.createObjectURL(blob);
            updateMessageAudio(messageId, 'ready', audioUrl);
          })
          .catch((err) => {
            console.error('[Widget] TTS error:', err);
            updateMessageAudio(messageId, 'error');
          });
      }
    }

    lastMessageCountRef.current = currentCount;
  }, [messages, isStreaming, voiceModeEnabled, speakUrl, updateMessageAudio]);


  const handleToggle = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  const handleSend = useCallback(
    (content: MessageContent) => {
      sendMessage(content);
    },
    [sendMessage]
  );

  const handleRetry = useCallback(() => {
    // Retry last message if there was an error
    const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUserMessage) {
      sendMessage({ text: lastUserMessage.content, image: lastUserMessage.image });
    }
  }, [messages, sendMessage]);

  // Convert messages to display format with audio state and image
  const displayMessages = messages.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    audioState: m.audioState,
    audioUrl: m.audioUrl,
    image: m.image,
  }));

  // Audio playback handlers
  const handleAudioPlay = useCallback(
    (messageId: string) => {
      updateMessageAudio(messageId, 'playing');
    },
    [updateMessageAudio]
  );

  const handleAudioPause = useCallback(
    (messageId: string) => {
      updateMessageAudio(messageId, 'paused');
    },
    [updateMessageAudio]
  );

  const handleAudioEnded = useCallback(
    (messageId: string) => {
      updateMessageAudio(messageId, 'ready');
    },
    [updateMessageAudio]
  );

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
        voiceModeEnabled={voiceModeEnabled}
        onVoiceModeToggle={handleVoiceModeToggle}
        isSpeaking={isSpeaking}
      >
        <MessageList
          messages={displayMessages}
          streamingContent={streamingContent}
          isStreaming={isStreaming}
          voiceModeEnabled={voiceModeEnabled}
          onAudioPlay={handleAudioPlay}
          onAudioPause={handleAudioPause}
          onAudioEnded={handleAudioEnded}
        />

        {error && (
          <div className="px-4 pb-2">
            <ErrorDisplay message={error} onRetry={handleRetry} />
          </div>
        )}

        {/* Quick actions bar - shows hardcoded actions at any level, manifest actions at Level 2+ */}
        {bridge && (
          <QuickActionsBar
            actions={quickActions}
            isLoading={isQuickActionsLoading}
            isExecuting={isQuickActionExecuting}
            executingActionId={executingActionId ?? undefined}
            onActionClick={handleQuickAction}
            autoCollapse={messages.some((m) => m.role === 'user')}
          />
        )}

        <InputArea
          onSend={handleSend}
          disabled={isStreaming}
          transcribeUrl={apiUrl.replace('/chat', '/transcribe')}
        />
      </ChatPanel>

      {/* Tour overlay */}
      <TourOverlay
        state={tour.state}
        onNext={tour.nextStep}
        onPrevious={tour.previousStep}
        onExit={tour.stopTour}
      />
    </div>
  );
}
