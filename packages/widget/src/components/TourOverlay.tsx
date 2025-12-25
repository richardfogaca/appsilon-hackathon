/**
 * TourOverlay
 *
 * Overlay component displayed during guided dashboard tours.
 * Shows step progress, narration text, and tour controls.
 */

import React from 'react';
import clsx from 'clsx';
import type { TourState } from '../hooks/useTour';

export interface TourOverlayProps {
  /** Current tour state */
  state: TourState;
  /** Called when user wants to skip to next step */
  onNext: () => void;
  /** Called when user wants to go back */
  onPrevious: () => void;
  /** Called when user wants to exit the tour */
  onExit: () => void;
  /** Additional class names */
  className?: string;
}

/**
 * Tour overlay displaying step progress and controls.
 * Positioned at the bottom of the screen during tours.
 */
export function TourOverlay({
  state,
  onNext,
  onPrevious,
  onExit,
  className,
}: TourOverlayProps): React.ReactElement | null {
  if (!state.isActive) {
    return null;
  }

  const { currentStep, totalSteps, step, title, isSpeaking, isLoading } = state;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Dashboard Tour"
      className={clsx(
        'shiny-ai-tour-overlay',
        'fixed bottom-6 left-1/2 z-[10001] -translate-x-1/2',
        'w-[90%] max-w-lg',
        'rounded-xl border border-border bg-background shadow-2xl',
        'animate-in slide-in-from-bottom-4 fade-in duration-300',
        className
      )}
    >
      {/* Header with title and progress */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <div className="flex items-center gap-2">
          <TourIcon className="h-5 w-5 text-primary" />
          <span className="text-sm font-medium text-foreground">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Step counter */}
          <span className="text-xs font-medium text-muted-foreground">
            Step {currentStep} of {totalSteps}
            {step && ` · ${step.sectionName}`}
          </span>
          {/* Speaking indicator */}
          {isSpeaking && (
            <span className="flex items-center gap-1 text-xs text-primary">
              <SoundWaveIcon className="h-4 w-4 animate-pulse" />
            </span>
          )}
          {/* Loading indicator */}
          {isLoading && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <LoadingSpinner className="h-4 w-4" />
            </span>
          )}
        </div>
      </div>

      {/* Narration text */}
      <div className="px-4 py-3">
        <p className="text-sm text-foreground leading-relaxed">
          {step?.narration ?? 'Loading...'}
        </p>
      </div>

      {/* Progress bar */}
      <div className="px-4 pb-2">
        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-500 ease-out"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between border-t border-border px-4 py-2">
        <button
          type="button"
          onClick={onExit}
          className={clsx(
            'rounded-md px-3 py-1.5 text-sm font-medium',
            'text-muted-foreground hover:text-foreground hover:bg-muted',
            'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
            'transition-colors'
          )}
        >
          Exit Tour
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={currentStep <= 1}
            className={clsx(
              'rounded-md px-3 py-1.5 text-sm font-medium',
              'border border-border',
              currentStep <= 1
                ? 'text-muted-foreground/50 cursor-not-allowed'
                : 'text-foreground hover:bg-muted',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
              'transition-colors'
            )}
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={currentStep >= totalSteps ? onExit : onNext}
            className={clsx(
              'rounded-md px-3 py-1.5 text-sm font-medium',
              'bg-primary text-primary-foreground',
              'hover:bg-primary/90',
              'focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2',
              'transition-colors'
            )}
          >
            {currentStep >= totalSteps ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

function TourIcon({ className }: { className?: string }) {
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
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function SoundWaveIcon({ className }: { className?: string }) {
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
      <path d="M2 10v4" />
      <path d="M6 6v12" />
      <path d="M10 8v8" />
      <path d="M14 4v16" />
      <path d="M18 8v8" />
      <path d="M22 10v4" />
    </svg>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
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
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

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
