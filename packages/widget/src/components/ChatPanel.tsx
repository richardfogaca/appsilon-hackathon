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
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat"
          className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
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
