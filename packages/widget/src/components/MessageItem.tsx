/**
 * MessageItem
 *
 * Single message display with markdown rendering.
 */

import React from 'react';
import clsx from 'clsx';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface DisplayMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface MessageItemProps {
  message: DisplayMessage;
  isStreaming?: boolean;
  className?: string;
}

/**
 * Renders a single chat message with markdown support.
 *
 * @example
 * ```tsx
 * <MessageItem
 *   message={{ role: 'assistant', content: '**Hello!**' }}
 *   isStreaming={false}
 * />
 * ```
 */
export function MessageItem({
  message,
  isStreaming = false,
  className,
}: MessageItemProps): React.ReactElement {
  const isUser = message.role === 'user';

  return (
    <div
      className={clsx(
        'shiny-ai-message-item',
        'flex w-full gap-3 px-4 py-3',
        isUser ? 'flex-row-reverse' : 'flex-row',
        className
      )}
    >
      {/* Avatar */}
      <div
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-medium',
          isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground'
        )}
        aria-hidden="true"
      >
        {isUser ? 'U' : 'AI'}
      </div>

      {/* Content */}
      <div
        className={clsx(
          'flex max-w-[80%] flex-col gap-1 rounded-lg px-3 py-2',
          isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-foreground'
        )}
      >
        {isStreaming && !message.content ? (
          <ThinkingIndicator />
        ) : (
          <>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {message.content}
              </ReactMarkdown>
            </div>

            {isStreaming && (
              <StreamingIndicator />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function StreamingIndicator(): React.ReactElement {
  return (
    <span className="inline-flex items-center gap-1" aria-label="Typing">
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
    </span>
  );
}

function ThinkingIndicator(): React.ReactElement {
  return (
    <div className="flex items-center gap-2 text-muted-foreground py-1" aria-label="Thinking">
      <svg
        className="h-4 w-4 animate-spin"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      <span className="text-sm">Thinking...</span>
    </div>
  );
}
