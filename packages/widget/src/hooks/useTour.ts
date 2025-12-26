/**
 * useTour Hook
 *
 * Manages guided dashboard tours with automatic step progression,
 * TTS narration, and visual actions (navigate, highlight, scroll).
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { useBridge } from '../providers/BridgeProvider';
import type { TourPlan, TourStep, TourAction } from '../lib/types';
import type { HighlightOptions } from '@shiny-ai/bridge';

export interface UseTourOptions {
  /** URL for the TTS API endpoint */
  speakUrl: string;
  /** Delay after audio ends before next step (ms) */
  stepDelay?: number;
  /** Voice to use for TTS */
  voice?: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
  /** Whether voice mode is enabled (controls TTS) */
  voiceModeEnabled?: boolean;
}

export interface TourState {
  /** Whether a tour is currently active */
  isActive: boolean;
  /** Current step number (1-indexed) */
  currentStep: number;
  /** Total number of steps */
  totalSteps: number;
  /** Current step data */
  step: TourStep | null;
  /** Tour title */
  title: string;
  /** Whether TTS is currently speaking */
  isSpeaking: boolean;
  /** Whether we're loading/executing actions */
  isLoading: boolean;
}

export interface UseTourResult {
  /** Current tour state */
  state: TourState;
  /** Start a tour with the given plan */
  startTour: (plan: TourPlan) => void;
  /** Stop the current tour */
  stopTour: () => void;
  /** Skip to next step */
  nextStep: () => void;
  /** Go back to previous step */
  previousStep: () => void;
}

const initialState: TourState = {
  isActive: false,
  currentStep: 0,
  totalSteps: 0,
  step: null,
  title: '',
  isSpeaking: false,
  isLoading: false,
};

/**
 * Map highlight type from tour action to bridge HighlightOptions
 */
function mapHighlightType(type?: string): HighlightOptions['type'] {
  switch (type) {
    case 'pulse':
      return 'pulse';
    case 'spotlight':
      return 'spotlight';
    case 'arrow':
      return 'arrow';
    case 'outline':
      return 'outline';
    case 'tooltip':
      return 'tooltip';
    default:
      return 'spotlight';
  }
}

export function useTour(options: UseTourOptions): UseTourResult {
  const { speakUrl, stepDelay: _stepDelay = 1000, voice = 'nova', voiceModeEnabled = false } = options;
  const { bridge } = useBridge();

  const [state, setState] = useState<TourState>(initialState);
  const planRef = useRef<TourPlan | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  /**
   * Execute a single tour action
   */
  const executeAction = useCallback(
    async (action: TourAction): Promise<void> => {
      if (!bridge) return;

      switch (action.type) {
        case 'navigate':
          if (action.params.path) {
            await bridge.navigateTo(action.params.path);
          }
          break;

        case 'highlight':
          if (action.params.selector) {
            await bridge.highlightElement(action.params.selector, {
              type: mapHighlightType(action.params.highlightType),
              label: action.params.label,
              duration: 0, // Persist until clearHighlights is called
            });
          }
          break;

        case 'scroll':
          if (action.params.selector) {
            await bridge.scrollToElement(action.params.selector);
          }
          break;

        case 'clearHighlights':
          await bridge.clearHighlights();
          break;
      }
    },
    [bridge]
  );

  /**
   * Speak text using TTS API
   */
  const speak = useCallback(
    async (text: string): Promise<void> => {
      // Stop any current audio
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }

      const abortController = new AbortController();
      abortRef.current = abortController;

      setState((s) => ({ ...s, isSpeaking: true }));

      try {
        const response = await fetch(speakUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voice }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error('TTS request failed');
        }

        // Get audio blob and play
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audioRef.current = audio;

        return new Promise((resolve) => {
          audio.onended = () => {
            setState((s) => ({ ...s, isSpeaking: false }));
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
            resolve();
          };

          audio.onerror = () => {
            setState((s) => ({ ...s, isSpeaking: false }));
            URL.revokeObjectURL(audioUrl);
            audioRef.current = null;
            resolve();
          };

          audio.play().catch(() => {
            setState((s) => ({ ...s, isSpeaking: false }));
            resolve();
          });
        });
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
        setState((s) => ({ ...s, isSpeaking: false }));
      }
    },
    [speakUrl, voice]
  );

  /**
   * Execute a tour step: run actions, then speak narration (if voice mode enabled)
   */
  const executeStep = useCallback(
    async (step: TourStep): Promise<void> => {
      setState((s) => ({ ...s, isLoading: true }));

      // Execute all actions in sequence
      for (const action of step.actions) {
        await executeAction(action);
        // Small delay between actions
        await new Promise((r) => setTimeout(r, 100));
      }

      setState((s) => ({ ...s, isLoading: false }));

      // Speak narration only if voice mode is enabled
      if (voiceModeEnabled) {
        await speak(step.narration);
      }
    },
    [executeAction, speak, voiceModeEnabled]
  );

  /**
   * Go to a specific step
   */
  const goToStep = useCallback(
    async (stepNumber: number): Promise<void> => {
      const plan = planRef.current;
      if (!plan || stepNumber < 1 || stepNumber > plan.totalSteps) return;

      const step = plan.steps.find((s) => s.stepNumber === stepNumber);
      if (!step) return;

      setState((s) => ({
        ...s,
        currentStep: stepNumber,
        step,
      }));

      await executeStep(step);
      // Tour now waits for user to click Next - no auto-advance
    },
    [executeStep]
  );

  /**
   * Start a new tour
   */
  const startTour = useCallback(
    (plan: TourPlan): void => {
      // Stop any existing tour
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }

      planRef.current = plan;

      setState({
        isActive: true,
        currentStep: 0,
        totalSteps: plan.totalSteps,
        step: null,
        title: plan.title,
        isSpeaking: false,
        isLoading: false,
      });

      // Start first step
      goToStep(1);
    },
    [goToStep]
  );

  /**
   * Stop the current tour
   */
  const stopTour = useCallback((): void => {
    // Stop audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
    }

    // Clear highlights
    if (bridge) {
      bridge.clearHighlights();
    }

    planRef.current = null;
    setState(initialState);
  }, [bridge]);

  /**
   * Go to next step, or finish tour if on last step
   */
  const nextStep = useCallback((): void => {
    const plan = planRef.current;
    if (!plan) return;

    // Stop current audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    if (state.currentStep >= plan.totalSteps) {
      // Tour complete - clear highlights and end
      if (bridge) {
        bridge.clearHighlights();
      }
      planRef.current = null;
      setState(initialState);
    } else {
      goToStep(state.currentStep + 1);
    }
  }, [state.currentStep, goToStep, bridge]);

  /**
   * Go back to previous step
   */
  const previousStep = useCallback((): void => {
    if (state.currentStep <= 1) return;

    // Stop current audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    goToStep(state.currentStep - 1);
  }, [state.currentStep, goToStep]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, []);

  return {
    state,
    startTour,
    stopTour,
    nextStep,
    previousStep,
  };
}
