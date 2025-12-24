/**
 * TranscriptionToggle
 *
 * Expandable section to show/hide message text transcription.
 */

import React, { useState } from 'react';
import clsx from 'clsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export interface TranscriptionToggleProps {
  content: string;
  defaultExpanded?: boolean;
  className?: string;
}

export function TranscriptionToggle({
  content,
  defaultExpanded = false,
  className,
}: TranscriptionToggleProps): React.ReactElement {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <div className={clsx('shiny-ai-transcription-toggle', className)}>
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className={clsx(
          'flex items-center gap-1.5 text-xs text-muted-foreground',
          'hover:text-foreground transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded'
        )}
        aria-expanded={isExpanded}
      >
        <ChevronIcon className="h-3 w-3" isExpanded={isExpanded} />
        <span>Read transcription</span>
      </button>

      {isExpanded && (
        <div className="mt-2 pt-2 border-t border-border">
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}

function ChevronIcon({ className, isExpanded }: { className?: string; isExpanded: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx(className, 'transition-transform', isExpanded && 'rotate-90')}
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
