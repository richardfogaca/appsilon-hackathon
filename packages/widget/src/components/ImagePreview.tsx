/**
 * ImagePreview
 *
 * Thumbnail preview with remove button for pending image attachments.
 */

import React from 'react';
import clsx from 'clsx';

export interface ImagePreviewProps {
  previewUrl: string;
  onRemove: () => void;
  className?: string;
}

export function ImagePreview({
  previewUrl,
  onRemove,
  className,
}: ImagePreviewProps): React.ReactElement {
  return (
    <div
      className={clsx(
        'shiny-ai-image-preview',
        'relative inline-block',
        className
      )}
    >
      <img
        src={previewUrl}
        alt="Attached image preview"
        className="max-h-20 rounded-lg border border-border object-cover"
      />
      <button
        type="button"
        onClick={onRemove}
        className={clsx(
          'absolute -right-2 -top-2',
          'flex h-5 w-5 items-center justify-center rounded-full',
          'bg-destructive text-destructive-foreground',
          'hover:bg-destructive/90 focus:outline-none focus:ring-2 focus:ring-ring'
        )}
        aria-label="Remove image"
      >
        <CloseIcon className="h-3 w-3" />
      </button>
    </div>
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
