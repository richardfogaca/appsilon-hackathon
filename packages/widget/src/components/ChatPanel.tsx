/**
 * ChatPanel
 *
 * Slide-in panel containing the chat interface.
 */

import React from 'react';
import clsx from 'clsx';

export interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  position?: 'bottom-right' | 'bottom-left';
  title?: string;
  children: React.ReactNode;
  className?: string;
  /** Whether voice mode (auto-play TTS) is enabled */
  voiceModeEnabled?: boolean;
  /** Callback when voice mode is toggled */
  onVoiceModeToggle?: (enabled: boolean) => void;
  /** Whether audio is currently playing */
  isSpeaking?: boolean;
}

/**
 * Slide-in panel for the chat interface.
 *
 * @example
 * ```tsx
 * <ChatPanel
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   title="AI Assistant"
 * >
 *   <MessageList messages={messages} />
 *   <InputArea onSend={handleSend} />
 * </ChatPanel>
 * ```
 */
export function ChatPanel({
  isOpen,
  onClose,
  position = 'bottom-right',
  title = 'AI Assistant',
  children,
  className,
  voiceModeEnabled = false,
  onVoiceModeToggle,
  isSpeaking = false,
}: ChatPanelProps): React.ReactElement | null {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={clsx(
        'shiny-ai-chat-panel',
        'fixed z-50 flex h-[600px] w-[400px] flex-col overflow-hidden rounded-lg border shadow-xl',
        'bg-background border-border',
        position === 'bottom-right'
          ? 'bottom-24 right-6'
          : 'bottom-24 left-6',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <div className="flex items-center gap-1">
          {/* Voice Mode Toggle */}
          {onVoiceModeToggle && (
            <button
              type="button"
              onClick={() => onVoiceModeToggle(!voiceModeEnabled)}
              aria-label={voiceModeEnabled ? 'Disable voice mode' : 'Enable voice mode'}
              aria-pressed={voiceModeEnabled}
              className={clsx(
                'rounded-md p-1 focus:outline-none focus:ring-2 focus:ring-primary',
                voiceModeEnabled
                  ? 'text-primary hover:bg-primary/10'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <SpeakerIcon className="h-5 w-5" isActive={voiceModeEnabled} isSpeaking={isSpeaking} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </div>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function SpeakerIcon({
  className,
  isActive,
  isSpeaking,
}: {
  className?: string;
  isActive?: boolean;
  isSpeaking?: boolean;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx(className, isSpeaking && 'animate-pulse')}
      aria-hidden="true"
    >
      {/* Speaker base */}
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      {/* Sound waves - shown when active */}
      {isActive ? (
        <>
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </>
      ) : (
        /* Muted line when off */
        <line x1="23" y1="9" x2="17" y2="15" />
      )}
    </svg>
  );
}
