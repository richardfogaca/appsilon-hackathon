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
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>

        {isStreaming && (
          <StreamingIndicator />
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
