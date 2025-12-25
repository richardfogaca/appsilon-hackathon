/**
 * InputArea
 *
 * Text input for composing and sending messages.
 * Includes voice input via microphone (Chrome/Edge only).
 * Supports image paste, drag-drop, and file picker.
 */

import React, { useState, useRef, useCallback } from 'react';
import clsx from 'clsx';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { useImageInput } from '../hooks/useImageInput';
import { ImagePreview } from './ImagePreview';
import type { MessageContent } from '../lib/types';

export interface InputAreaProps {
  onSend: (content: MessageContent) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  transcribeUrl?: string;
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
  transcribeUrl,
}: InputAreaProps): React.ReactElement {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Image input - paste, drag-drop, file picker
  const {
    pendingImage,
    isDragging,
    fileInputRef,
    handlePaste,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    handleFileSelect,
    openFilePicker,
    clearImage,
  } = useImageInput();

  // Voice input - auto-sends transcript when user stops speaking
  const { isSupported: isVoiceSupported, isRecording, isTranscribing, startRecording, stopRecording } =
    useSpeechRecognition({
      onTranscript: (transcript) => {
        if (transcript && !disabled) {
          onSend({ text: transcript });
        }
      },
      transcribeUrl,
    });

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    const hasContent = trimmed || pendingImage;

    if (hasContent && !disabled) {
      onSend({
        text: trimmed,
        image: pendingImage
          ? { base64: pendingImage.base64, mimeType: pendingImage.mimeType }
          : undefined,
      });
      setValue('');
      clearImage();

      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  }, [value, disabled, onSend, pendingImage, clearImage]);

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

  const hasContent = value.trim() || pendingImage;

  return (
    <div
      className={clsx(
        'shiny-ai-input-area',
        'flex flex-col gap-2 border-t border-border bg-background px-4 py-3',
        isDragging && 'ring-2 ring-primary ring-inset',
        className
      )}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      {/* Hidden file input for image picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        aria-hidden="true"
      />

      {/* Image preview */}
      {pendingImage && (
        <ImagePreview
          previewUrl={pendingImage.previewUrl}
          onRemove={clearImage}
        />
      )}

      {/* Input row */}
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          disabled={disabled}
          placeholder={isDragging ? 'Drop image here...' : placeholder}
          rows={1}
          className={clsx(
            'flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background',
            'placeholder:text-muted-foreground',
            'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50'
          )}
          aria-label="Message input"
        />

        {/* Add image button */}
        <button
          type="button"
          onClick={openFilePicker}
          disabled={disabled}
          className={clsx(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
            'border border-input bg-background',
            'hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50'
          )}
          aria-label="Add image"
        >
          <ImageIcon className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || !hasContent}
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
            disabled={disabled || isTranscribing}
            className={clsx(
              'shiny-ai-mic-button',
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
              'border border-input bg-background',
              'hover:bg-muted focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
              'disabled:cursor-not-allowed disabled:opacity-50',
              isRecording && 'shiny-ai-mic-recording',
              isTranscribing && 'shiny-ai-mic-transcribing'
            )}
            aria-label={isTranscribing ? 'Transcribing...' : isRecording ? 'Stop recording' : 'Start voice input'}
          >
            {isTranscribing ? (
              <TranscribingIcon className="h-5 w-5" />
            ) : (
              <MicIcon className="h-5 w-5" isRecording={isRecording} />
            )}
          </button>
        )}
      </div>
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

function TranscribingIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#3b82f6"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={clsx(className, 'animate-pulse')}
      aria-hidden="true"
    >
      {/* Audio waveform lines */}
      <line x1="4" y1="12" x2="4" y2="12" />
      <line x1="8" y1="8" x2="8" y2="16" />
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="16" y1="8" x2="16" y2="16" />
      <line x1="20" y1="12" x2="20" y2="12" />
    </svg>
  );
}

function ImageIcon({ className }: { className?: string }) {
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
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}
