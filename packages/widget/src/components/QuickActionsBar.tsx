/**
 * QuickActionsBar
 *
 * Horizontal bar showing contextual quick actions.
 * Displays action chips that execute immediately when clicked.
 * Supports collapsed mode with smooth animations.
 */

import React, { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import type { QuickAction } from '../lib/types';

export interface QuickActionsBarProps {
  /** Available quick actions */
  actions: QuickAction[];
  /** Whether actions are loading */
  isLoading?: boolean;
  /** Whether an action is currently executing */
  isExecuting?: boolean;
  /** ID of the action currently executing */
  executingActionId?: string;
  /** Called when a quick action is clicked */
  onActionClick: (action: QuickAction) => void;
  /** Whether to auto-collapse (after first message) */
  autoCollapse?: boolean;
  /** Additional class names */
  className?: string;
}

/**
 * Quick actions bar displaying contextual action buttons.
 * Positioned above the input area in the chat panel.
 * Collapses to a toggle button after user interaction.
 */
export function QuickActionsBar({
  actions,
  isLoading = false,
  isExecuting = false,
  executingActionId,
  onActionClick,
  autoCollapse = false,
  className,
}: QuickActionsBarProps): React.ReactElement | null {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const hasAutoCollapsed = useRef(false);

  // Auto-collapse ONCE when autoCollapse prop first becomes true
  useEffect(() => {
    if (autoCollapse && !hasAutoCollapsed.current) {
      hasAutoCollapsed.current = true;
      setIsCollapsed(true);
    }
  }, [autoCollapse]);

  // Don't render if no actions and not loading
  if (actions.length === 0 && !isLoading) {
    return null;
  }

  const handleToggle = () => {
    setIsCollapsed((prev) => !prev);
  };

  return (
    <div
      className={clsx(
        'shiny-ai-quick-actions',
        'border-t border-border bg-muted/30',
        'overflow-hidden',
        className
      )}
    >
      <div
        role="toolbar"
        aria-label="Quick Actions"
        className={clsx(
          'flex items-center gap-2 px-4 py-2 scrollbar-hide',
          'transition-all duration-200 ease-out',
          isCollapsed ? 'max-h-10' : 'max-h-20 overflow-x-auto'
        )}
      >
        {/* Toggle button - always visible at start */}
        <button
          type="button"
          onClick={handleToggle}
          className={clsx(
            'flex items-center justify-center flex-shrink-0',
            'rounded-full p-1.5',
            'text-muted-foreground hover:text-foreground',
            'hover:bg-muted',
            'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1',
            'transition-colors duration-150'
          )}
          aria-label={isCollapsed ? 'Show quick actions' : 'Hide quick actions'}
          aria-expanded={!isCollapsed}
        >
          <ZapIcon className="h-4 w-4" />
        </button>

        {isCollapsed ? (
          // Collapsed view - just label
          <button
            type="button"
            onClick={handleToggle}
            className={clsx(
              'flex items-center gap-1.5 flex-1',
              'text-xs font-medium text-muted-foreground',
              'hover:text-foreground',
              'transition-colors duration-150'
            )}
            aria-label="Show quick actions"
          >
            <span>Quick Actions</span>
            <ChevronRightIcon className="h-3 w-3" />
          </button>
        ) : isLoading ? (
          // Loading skeleton
          <>
            <SkeletonChip />
            <SkeletonChip width="w-20" />
            <SkeletonChip width="w-24" />
          </>
        ) : (
          // Expanded view - action chips with fade-in animation
          <>
            {actions.map((action, index) => (
              <button
                key={action.id}
                type="button"
                onClick={() => onActionClick(action)}
                disabled={!action.isEnabled || isExecuting}
                className={clsx(
                  'flex items-center gap-1.5 whitespace-nowrap',
                  'rounded-full px-3 py-1.5 text-xs font-medium',
                  'bg-background border border-border',
                  'hover:bg-muted hover:border-primary/50',
                  'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-1',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'transition-all duration-150',
                  'animate-fade-in',
                  executingActionId === action.id && 'animate-pulse'
                )}
                style={{ animationDelay: `${index * 50}ms` }}
                aria-label={action.name}
              >
                <ActionIcon name={action.icon} className="h-3.5 w-3.5" />
                <span>{action.name}</span>
                {executingActionId === action.id && (
                  <LoadingSpinner className="ml-1 h-3 w-3" />
                )}
              </button>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Skeleton chip for loading state
 */
function SkeletonChip({ width = 'w-16' }: { width?: string }) {
  return (
    <div
      className={clsx(
        'rounded-full px-3 py-1.5',
        'bg-muted animate-pulse',
        'h-7',
        width
      )}
      aria-hidden="true"
    />
  );
}

/**
 * Zap icon for collapsed toggle button
 */
function ZapIcon({ className }: { className?: string }) {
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
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

/**
 * Chevron up icon
 */
function ChevronUpIcon({ className }: { className?: string }) {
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
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}

/**
 * Chevron right icon
 */
function ChevronRightIcon({ className }: { className?: string }) {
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
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

/**
 * Action icon component - renders appropriate icon based on name
 */
function ActionIcon({
  name,
  className,
}: {
  name?: string;
  className?: string;
}) {
  const iconProps = {
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (name) {
    case 'x-circle':
      return (
        <svg {...iconProps}>
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case 'filter':
      return (
        <svg {...iconProps}>
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
      );
    case 'download':
      return (
        <svg {...iconProps}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" x2="12" y1="15" y2="3" />
        </svg>
      );
    case 'refresh-cw':
    case 'refresh':
      return (
        <svg {...iconProps}>
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...iconProps}>
          <line x1="12" x2="12" y1="5" y2="19" />
          <line x1="5" x2="19" y1="12" y2="12" />
        </svg>
      );
    case 'edit':
      return (
        <svg {...iconProps}>
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...iconProps}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case 'arrow-right':
      return (
        <svg {...iconProps}>
          <line x1="5" x2="19" y1="12" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...iconProps}>
          <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...iconProps}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...iconProps}>
          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
          <path d="M4 22h16" />
          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
          <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
        </svg>
      );
    case 'building':
      return (
        <svg {...iconProps}>
          <rect x="4" y="2" width="16" height="20" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01" />
          <path d="M16 6h.01" />
          <path d="M12 6h.01" />
          <path d="M12 10h.01" />
          <path d="M12 14h.01" />
          <path d="M16 10h.01" />
          <path d="M16 14h.01" />
          <path d="M8 10h.01" />
          <path d="M8 14h.01" />
        </svg>
      );
    case 'map':
      return (
        <svg {...iconProps}>
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
          <line x1="9" x2="9" y1="3" y2="18" />
          <line x1="15" x2="15" y1="6" y2="21" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...iconProps}>
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          <path d="M5 3v4" />
          <path d="M19 17v4" />
          <path d="M3 5h4" />
          <path d="M17 19h4" />
        </svg>
      );
    case 'zap':
    default:
      return (
        <svg {...iconProps}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      );
  }
}

/**
 * Loading spinner for executing state
 */
function LoadingSpinner({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={clsx(className, 'animate-spin')}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" strokeOpacity="1" />
    </svg>
  );
}
