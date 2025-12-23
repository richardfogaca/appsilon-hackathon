/**
 * ToolCallIndicator
 *
 * Shows the status of tool execution.
 */

import React from 'react';
import clsx from 'clsx';

export interface ToolCallIndicatorProps {
  toolName: string;
  status: 'pending' | 'executing' | 'completed' | 'error';
  className?: string;
}

/**
 * Displays tool execution status with visual feedback.
 *
 * @example
 * ```tsx
 * <ToolCallIndicator
 *   toolName="navigateTo"
 *   status="executing"
 * />
 * ```
 */
export function ToolCallIndicator({
  toolName,
  status,
  className,
}: ToolCallIndicatorProps): React.ReactElement {
  const statusConfig = {
    pending: {
      icon: <ClockIcon className="h-4 w-4" />,
      label: 'Pending',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
    },
    executing: {
      icon: <SpinnerIcon className="h-4 w-4 animate-spin" />,
      label: 'Executing',
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    },
    completed: {
      icon: <CheckIcon className="h-4 w-4" />,
      label: 'Completed',
      color: 'text-green-600 dark:text-green-400',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
    },
    error: {
      icon: <AlertIcon className="h-4 w-4" />,
      label: 'Error',
      color: 'text-red-600 dark:text-red-400',
      bgColor: 'bg-red-100 dark:bg-red-900/30',
    },
  };

  const config = statusConfig[status];

  return (
    <div
      className={clsx(
        'shiny-ai-tool-indicator',
        'inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium',
        config.bgColor,
        config.color,
        className
      )}
      role="status"
      aria-label={`Tool ${toolName} is ${config.label.toLowerCase()}`}
    >
      {config.icon}
      <span>{formatToolName(toolName)}</span>
      <span className="sr-only">{config.label}</span>
    </div>
  );
}

function formatToolName(name: string): string {
  // Convert camelCase to readable format
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

function ClockIcon({ className }: { className?: string }) {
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
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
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
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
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
      <polyline points="20 6 9 17 4 12" />
    </svg>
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
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}
