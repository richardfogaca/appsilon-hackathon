/**
 * useSpeechRecognition Hook
 *
 * Provides speech-to-text functionality with two modes:
 * 1. Server-side: Uses MediaRecorder + OpenAI transcription (better accuracy, all browsers)
 * 2. Browser-side: Uses Web Speech API (Chrome/Edge only, fallback)
 *
 * Auto-sends transcript when user stops speaking.
 */

import { useState, useRef, useCallback, useEffect } from 'react';

// Web Speech API types (not available in all TypeScript configs)
interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognition;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface UseSpeechRecognitionOptions {
  onTranscript: (transcript: string) => void;
  lang?: string;
  /** Server URL for transcription. If provided, uses server-side transcription (recommended). */
  transcribeUrl?: string;
}

export interface UseSpeechRecognitionResult {
  isSupported: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  startRecording: () => void;
  stopRecording: () => void;
  error: string | null;
}

/**
 * Hook for speech recognition with server-side or browser-side transcription.
 *
 * @example
 * ```tsx
 * // Server-side transcription (recommended - better accuracy)
 * const { isRecording, startRecording, stopRecording } = useSpeechRecognition({
 *   onTranscript: (text) => sendMessage(text),
 *   transcribeUrl: 'http://localhost:3000/api/transcribe',
 * });
 *
 * // Browser-side fallback (Chrome/Edge only)
 * const { isRecording, startRecording, stopRecording } = useSpeechRecognition({
 *   onTranscript: (text) => sendMessage(text),
 * });
 * ```
 */
export function useSpeechRecognition({
  onTranscript,
  lang = 'en-US',
  transcribeUrl,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs for cleanup
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Check browser support
  const browserSpeechSupported =
    typeof window !== 'undefined' &&
    (!!window.SpeechRecognition || !!window.webkitSpeechRecognition);

  const mediaRecorderSupported =
    typeof window !== 'undefined' && !!window.MediaRecorder;

  // Server-side mode uses MediaRecorder; browser mode uses Web Speech API
  const useServerMode = !!transcribeUrl && mediaRecorderSupported;
  const isSupported = useServerMode ? mediaRecorderSupported : browserSpeechSupported;

  // Server-side transcription using MediaRecorder
  const startServerRecording = useCallback(async () => {
    if (!transcribeUrl) return;

    setError(null);
    audioChunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Use webm format - widely supported
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (audioChunksRef.current.length === 0) {
          setError('No audio recorded');
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        // Send to server for transcription
        setIsTranscribing(true);
        try {
          const formData = new FormData();
          formData.append('audio', audioBlob, 'recording.webm');

          const response = await fetch(transcribeUrl, {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Server error: ${response.status}`);
          }

          const data = await response.json();
          if (data.text) {
            onTranscript(data.text.trim());
          } else {
            setError('No transcription returned');
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Transcription failed';
          setError(message);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.onerror = () => {
        setError('Recording failed');
        setIsRecording(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to access microphone';
      if (message.includes('NotAllowedError') || message.includes('Permission')) {
        setError('Microphone access denied');
      } else {
        setError(message);
      }
    }
  }, [transcribeUrl, onTranscript]);

  const stopServerRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  // Browser-side speech recognition (Web Speech API)
  const startBrowserRecording = useCallback(() => {
    if (!browserSpeechSupported) {
      setError('Speech recognition not supported in this browser');
      return;
    }

    setError(null);

    const SpeechRecognitionClass =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      return;
    }

    const recognition = new SpeechRecognitionClass();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = lang;

    recognition.onstart = () => {
      setIsRecording(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const result = event.results[0];
      if (result?.isFinal) {
        const transcript = result[0]?.transcript;
        if (transcript) {
          onTranscript(transcript.trim());
        }
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const errorMessages: Record<string, string> = {
        'not-allowed': 'Microphone access denied',
        'no-speech': 'No speech detected',
        'audio-capture': 'No microphone found',
        network: 'Network error',
        aborted: 'Recording cancelled',
      };
      setError(errorMessages[event.error] || `Error: ${event.error}`);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsRecording(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setError('Failed to start recording');
      setIsRecording(false);
    }
  }, [browserSpeechSupported, lang, onTranscript]);

  const stopBrowserRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  // Choose the appropriate recording method
  const startRecording = useServerMode ? startServerRecording : startBrowserRecording;
  const stopRecording = useServerMode ? stopServerRecording : stopBrowserRecording;

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    isSupported,
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    error,
  };
}
