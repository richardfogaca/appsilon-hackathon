/**
 * InputArea
 *
 * Text input for composing and sending messages.
 * Includes voice input via microphone (Chrome/Edge only).
 */

import React, { useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

export interface InputAreaProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Message input with send button.
 * Supports Enter to send and Shift+Enter for newlines.
 *
 * @example
 * ```tsx
 * <InputArea
 *   onSend={handleSend}
 *   disabled={isStreaming}
 *   placeholder="Type a message..."
 * />
 * ```
 */
export function InputArea({
  onSend,
  disabled = false,
  placeholder = 'Type a message...',
  className,
}: InputAreaProps): React.ReactElement {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Voice input - auto-sends transcript when user stops speaking
  const { isSupported: isVoiceSupported, isRecording, startRecording, stopRecording } =
    useSpeechRecognition({
      onTranscript: (transcript) => {
        if (transcript && !disabled) {
          onSend(transcript);
        }
      },
    });

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (trimmed && !disabled) {
      onSend(trimmed);
      setValue('');

      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [value, disabled, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);

    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
  };

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div
      className={clsx(
        'shiny-ai-input-area',
        'flex items-end gap-2 border-t border-border bg-background px-4 py-3',
        className
      )}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={placeholder}
        rows={1}
        className={clsx(
          'flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background',
          'placeholder:text-muted-foreground',
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50'
        )}
        aria-label="Message input"
      />

      <button
        type="button"
        onClick={handleSend}
        disabled={disabled || !value.trim()}
        className={clsx(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
          'bg-primary text-primary-foreground',
          'hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50'
        )}
        aria-label="Send message"
      >
        <SendIcon className="h-5 w-5" />
      </button>

      {/* Voice input button - only shown on supported browsers */}
      {isVoiceSupported && (
        <button
          type="button"
          onClick={handleMicClick}
          disabled={disabled}
          className={clsx(
            'shiny-ai-mic-button',
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            'border border-input bg-background',
            'hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            isRecording && 'shiny-ai-mic-recording'
          )}
          aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
        >
          <MicIcon className="h-5 w-5" isRecording={isRecording} />
        </button>
      )}
    </div>
  );
}

function SendIcon({ className }: { className?: string }) {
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
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

function MicIcon({ className, isRecording }: { className?: string; isRecording?: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke={isRecording ? '#ef4444' : 'currentColor'}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Microphone body */}
      <rect x="9" y="2" width="6" height="11" rx="3" />
      {/* Stand */}
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      {/* Base */}
      <line x1="12" y1="19" x2="12" y2="22" />
      <line x1="8" y1="22" x2="16" y2="22" />
    </svg>
  );
}
