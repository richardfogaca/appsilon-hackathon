/**
 * AudioPlayer
 *
 * Compact audio player with play/pause, waveform visualization, and progress.
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import clsx from 'clsx';

export interface AudioPlayerProps {
  audioUrl: string;
  autoPlay?: boolean;
  onPlayStateChange?: (isPlaying: boolean) => void;
  onEnded?: () => void;
  className?: string;
}

export function AudioPlayer({
  audioUrl,
  autoPlay = false,
  onPlayStateChange,
  onEnded,
  className,
}: AudioPlayerProps): React.ReactElement {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Store callbacks and autoPlay in refs to avoid effect re-runs
  const onPlayStateChangeRef = useRef(onPlayStateChange);
  const onEndedRef = useRef(onEnded);
  // autoPlay should only affect initial mount - use ref to prevent re-runs when audioState changes
  const autoPlayRef = useRef(autoPlay);

  // Keep refs up to date (but these updates won't trigger the audio effect)
  useEffect(() => {
    onPlayStateChangeRef.current = onPlayStateChange;
  }, [onPlayStateChange]);

  useEffect(() => {
    onEndedRef.current = onEnded;
  }, [onEnded]);

  // Create audio element - only re-run when audioUrl changes
  useEffect(() => {
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    let hasAutoPlayed = false;
    const shouldAutoPlay = autoPlayRef.current;

    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('canplaythrough', () => {
      if (shouldAutoPlay && !hasAutoPlayed) {
        hasAutoPlayed = true;
        audio.play().catch(() => {});
      }
    });

    audio.addEventListener('playing', () => {
      setIsPlaying(true);
      onPlayStateChangeRef.current?.(true);
    });

    audio.addEventListener('pause', () => {
      setIsPlaying(false);
      onPlayStateChangeRef.current?.(false);
    });

    audio.addEventListener('ended', () => {
      setIsPlaying(false);
      onPlayStateChangeRef.current?.(false);
      onEndedRef.current?.();
    });

    audio.load();

    return () => {
      audio.pause();
      audio.src = '';
    };
  }, [audioUrl]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {});
    }
  }, [isPlaying]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || duration === 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newTime = (clickX / rect.width) * duration;
    audio.currentTime = newTime;
  }, [duration]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className={clsx('shiny-ai-audio-player', 'flex items-center gap-3', className)}>
      {/* Play/Pause Button */}
      <button
        type="button"
        onClick={togglePlay}
        className={clsx(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          'bg-primary text-primary-foreground',
          'hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring'
        )}
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <PauseIcon className="h-4 w-4" /> : <PlayIcon className="h-4 w-4" />}
      </button>

      {/* Waveform / Progress Bar */}
      <div
        className="relative h-8 flex-1 cursor-pointer"
        onClick={handleSeek}
        role="slider"
        aria-label="Audio progress"
        aria-valuenow={currentTime}
        aria-valuemin={0}
        aria-valuemax={duration}
      >
        {/* Background waveform bars */}
        <div className="absolute inset-0 flex items-center gap-0.5">
          {Array.from({ length: 24 }).map((_, i) => {
            // Generate pseudo-random heights for waveform effect
            const height = 20 + Math.sin(i * 0.8) * 15 + Math.cos(i * 1.2) * 10;
            const isActive = (i / 24) * 100 <= progress;
            return (
              <div
                key={i}
                className={clsx(
                  'flex-1 rounded-sm transition-colors',
                  isActive ? 'bg-primary' : 'bg-muted'
                )}
                style={{ height: `${height}%` }}
              />
            );
          })}
        </div>
      </div>

      {/* Time Display */}
      <div className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatTime(currentTime)} / {formatTime(duration)}
      </div>
    </div>
  );
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  );
}

function PauseIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </svg>
  );
}
