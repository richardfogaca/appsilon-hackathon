/**
 * ErrorDisplay
 *
 * Shows error messages with retry option.
 */

import React from 'react';
import clsx from 'clsx';

export interface ErrorDisplayProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

/**
 * Error message display with optional retry button.
 *
 * @example
 * ```tsx
 * <ErrorDisplay
 *   message="Failed to send message"
 *   onRetry={() => retrySend()}
 * />
 * ```
 */
export function ErrorDisplay({
  message,
  onRetry,
  className,
}: ErrorDisplayProps): React.ReactElement {
  return (
    <div
      className={clsx(
        'shiny-ai-error',
        'flex items-center gap-3 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3',
        className
      )}
      role="alert"
    >
      <AlertIcon className="h-5 w-5 shrink-0 text-destructive" />

      <p className="flex-1 text-sm text-destructive">{message}</p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-md px-3 py-1 text-sm font-medium text-destructive hover:bg-destructive/20 focus:outline-none focus:ring-2 focus:ring-destructive focus:ring-offset-2"
        >
          Retry
        </button>
      )}
    </div>
  );
}

function AlertIcon({ className }: { className?: string }) {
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
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}
