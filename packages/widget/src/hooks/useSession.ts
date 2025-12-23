/**
 * useSession Hook
 *
 * Manages session ID for the chat widget.
 * Persists to sessionStorage so it survives page refreshes.
 */

import { useState, useCallback, useEffect } from 'react';

const SESSION_STORAGE_KEY = 'shiny-ai-session-id';

/**
 * Generate a new session ID
 */
function generateSessionId(): string {
  return crypto.randomUUID();
}

/**
 * Get session ID from storage or generate new one
 */
function getOrCreateSessionId(): string {
  const stored = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (stored) {
    return stored;
  }

  const newId = generateSessionId();
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, newId);
  return newId;
}

export interface UseSessionReturn {
  sessionId: string;
  regenerate: () => void;
}

/**
 * Hook for managing session ID
 *
 * @returns Session ID and regenerate function
 */
export function useSession(): UseSessionReturn {
  const [sessionId, setSessionId] = useState<string>(() => getOrCreateSessionId());

  // Sync to sessionStorage when sessionId changes
  useEffect(() => {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  }, [sessionId]);

  const regenerate = useCallback(() => {
    const newId = generateSessionId();
    setSessionId(newId);
  }, []);

  return {
    sessionId,
    regenerate,
  };
}
