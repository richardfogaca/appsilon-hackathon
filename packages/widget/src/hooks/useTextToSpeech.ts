/**
 * useTextToSpeech
 *
 * Hook for text-to-speech functionality using server-side TTS API.
 * Manages audio playback, queuing, and state.
 */

import { useState, useRef, useCallback } from 'react';

export interface UseTextToSpeechOptions {
  /** URL of the TTS API endpoint */
  speakUrl: string;
  /** Whether voice mode is enabled */
  enabled: boolean;
  /** Voice to use (default: 'nova') */
  voice?: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
}

export interface UseTextToSpeechResult {
  /** Speak the given text */
  speak: (text: string) => Promise<void>;
  /** Whether audio is currently playing */
  isSpeaking: boolean;
  /** Whether audio is being fetched/loaded */
  isLoading: boolean;
  /** Stop current playback */
  stop: () => void;
  /** Error message if any */
  error: string | null;
}

export function useTextToSpeech({
  speakUrl,
  enabled,
  voice = 'nova',
}: UseTextToSpeechOptions): UseTextToSpeechResult {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    // Stop current audio playback
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    // Abort any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsSpeaking(false);
    setIsLoading(false);
  }, []);

  const speak = useCallback(
    async (text: string): Promise<void> => {
      if (!enabled || !text.trim()) {
        return;
      }

      // Stop any current playback before starting new
      stop();

      setError(null);
      setIsLoading(true);

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const response = await fetch(speakUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text, voice }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `TTS request failed: ${response.status}`);
        }

        // Use MediaSource for streaming audio playback
        if ('MediaSource' in window && response.body) {
          const mediaSource = new MediaSource();
          const audioUrl = URL.createObjectURL(mediaSource);
          const audio = new Audio(audioUrl);
          audioRef.current = audio;

          mediaSource.addEventListener('sourceopen', async () => {
            try {
              const sourceBuffer = mediaSource.addSourceBuffer('audio/mpeg');
              const reader = response.body!.getReader();

              // Start playing as soon as we have some data
              let started = false;

              const pump = async (): Promise<void> => {
                const { done, value } = await reader.read();

                if (done) {
                  if (mediaSource.readyState === 'open') {
                    sourceBuffer.addEventListener('updateend', () => {
                      if (mediaSource.readyState === 'open') {
                        mediaSource.endOfStream();
                      }
                    }, { once: true });
                  }
                  return;
                }

                // Wait for buffer to be ready
                if (sourceBuffer.updating) {
                  await new Promise<void>((resolve) => {
                    sourceBuffer.addEventListener('updateend', () => resolve(), { once: true });
                  });
                }

                sourceBuffer.appendBuffer(value);

                // Start playback after first chunk
                if (!started) {
                  started = true;
                  setIsLoading(false);
                  setIsSpeaking(true);
                  audio.play().catch(() => {});
                }

                // Continue pumping
                await new Promise<void>((resolve) => {
                  sourceBuffer.addEventListener('updateend', () => resolve(), { once: true });
                });
                await pump();
              };

              await pump();
            } catch (streamError) {
              console.error('[TTS] Streaming error:', streamError);
            }
          });

          audio.onended = () => {
            setIsSpeaking(false);
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
          };

          audio.onerror = () => {
            setError('Audio playback failed');
            setIsSpeaking(false);
            setIsLoading(false);
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
          };
        } else {
          // Fallback: wait for full blob (slower)
          const audioBlob = await response.blob();
          const audioUrl = URL.createObjectURL(audioBlob);
          const audio = new Audio(audioUrl);
          audioRef.current = audio;

          audio.onloadeddata = () => {
            setIsLoading(false);
            setIsSpeaking(true);
          };

          audio.onended = () => {
            setIsSpeaking(false);
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
          };

          audio.onerror = () => {
            setError('Audio playback failed');
            setIsSpeaking(false);
            setIsLoading(false);
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
          };

          await audio.play();
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }

        const message = err instanceof Error ? err.message : 'Text-to-speech failed';
        console.error('[useTextToSpeech] Error:', message);
        setError(message);
        setIsLoading(false);
      }
    },
    [enabled, speakUrl, voice, stop]
  );

  return {
    speak,
    isSpeaking,
    isLoading,
    stop,
    error,
  };
}
