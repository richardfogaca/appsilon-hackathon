/**
 * FloatingButton
 *
 * Toggle button for opening/closing the chat panel.
 * Fixed position in the corner with keyboard accessibility.
 */

import React from 'react';
import clsx from 'clsx';

export interface FloatingButtonProps {
  isOpen: boolean;
  onClick: () => void;
  position?: 'bottom-right' | 'bottom-left';
  className?: string;
}

/**
 * Floating action button to toggle the chat panel.
 *
 * @example
 * ```tsx
 * <FloatingButton
 *   isOpen={isPanelOpen}
 *   onClick={() => setIsPanelOpen(!isPanelOpen)}
 *   position="bottom-right"
 * />
 * ```
 */
export function FloatingButton({
  isOpen,
  onClick,
  position = 'bottom-right',
  className,
}: FloatingButtonProps): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? 'Close chat assistant' : 'Open chat assistant'}
      aria-expanded={isOpen}
      className={clsx(
        'shiny-ai-floating-button',
        'fixed z-50 flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2',
        'bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary',
        position === 'bottom-right' ? 'bottom-6 right-6' : 'bottom-6 left-6',
        className
      )}
    >
      {isOpen ? (
        <CloseIcon className="h-6 w-6" />
      ) : (
        <ChatIcon className="h-6 w-6" />
      )}
    </button>
  );
}

function ChatIcon({ className }: { className?: string }) {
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
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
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
