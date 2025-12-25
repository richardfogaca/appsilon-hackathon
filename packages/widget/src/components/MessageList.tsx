/**
 * MessageList
 *
 * Scrollable list of chat messages.
 */

import React, { useRef, useEffect } from 'react';
import clsx from 'clsx';
import { MessageItem } from './MessageItem';
import type { AudioState } from '../hooks/useChat';
import type { ImageAttachment } from '../lib/types';

interface DisplayMessage {
  id?: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  audioState?: AudioState;
  audioUrl?: string;
  image?: ImageAttachment;
}

export interface MessageListProps {
  messages: DisplayMessage[];
  streamingContent?: string;
  isStreaming?: boolean;
  className?: string;
  voiceModeEnabled?: boolean;
  onAudioPlay?: (messageId: string) => void;
  onAudioPause?: (messageId: string) => void;
  onAudioEnded?: (messageId: string) => void;
}

/**
 * Scrollable container for chat messages.
 * Auto-scrolls to bottom when new messages arrive.
 *
 * @example
 * ```tsx
 * <MessageList
 *   messages={messages}
 *   streamingContent={currentStreamText}
 *   isStreaming={isAssistantTyping}
 * />
 * ```
 */
export function MessageList({
  messages,
  streamingContent,
  isStreaming = false,
  className,
  voiceModeEnabled = false,
  onAudioPlay,
  onAudioPause,
  onAudioEnded,
}: MessageListProps): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldAutoScroll = useRef(true);

  // Track if user has scrolled up
  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    shouldAutoScroll.current = isAtBottom;
  };

  // Auto-scroll when messages change
  useEffect(() => {
    if (shouldAutoScroll.current && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const allMessages: DisplayMessage[] = [...messages];

  // Add streaming message if content is being streamed AND we're still streaming
  if (streamingContent && isStreaming) {
    allMessages.push({
      role: 'assistant',
      content: streamingContent,
    });
  } else if (isStreaming && !streamingContent) {
    allMessages.push({
      role: 'assistant',
      content: '',
    });
  }

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className={clsx(
        'shiny-ai-message-list',
        'flex-1 overflow-y-auto',
        className
      )}
      role="log"
      aria-live="polite"
      aria-label="Chat messages"
    >
      {allMessages.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col gap-1 py-4">
          {allMessages.map((message, index) => (
            <MessageItem
              key={message.id ?? index}
              message={message}
              image={message.image}
              isStreaming={isStreaming && index === allMessages.length - 1 && message.role === 'assistant'}
              voiceModeEnabled={voiceModeEnabled}
              audioState={message.audioState}
              audioUrl={message.audioUrl}
              onAudioPlay={message.id ? () => onAudioPlay?.(message.id!) : undefined}
              onAudioPause={message.id ? () => onAudioPause?.(message.id!) : undefined}
              onAudioEnded={message.id ? () => onAudioEnded?.(message.id!) : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState(): React.ReactElement {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center text-muted-foreground">
      <ChatIcon className="h-12 w-12 opacity-50" />
      <div>
        <p className="font-medium">How can I help you today?</p>
        <p className="text-sm">Ask me anything about this dashboard.</p>
      </div>
    </div>
  );
}

function ChatIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
