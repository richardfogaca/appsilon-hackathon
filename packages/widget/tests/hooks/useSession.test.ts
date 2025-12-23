import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSession } from '@/hooks/useSession';

describe('useSession', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('generates a session ID on first render', () => {
    const { result } = renderHook(() => useSession());

    expect(result.current.sessionId).toBeDefined();
    expect(result.current.sessionId).toMatch(/^test-session-id-/);
  });

  it('persists session ID across renders', () => {
    const { result, rerender } = renderHook(() => useSession());
    const firstSessionId = result.current.sessionId;

    rerender();

    expect(result.current.sessionId).toBe(firstSessionId);
  });

  it('stores session ID in sessionStorage', () => {
    const { result } = renderHook(() => useSession());

    expect(window.sessionStorage.getItem('shiny-ai-session-id')).toBe(
      result.current.sessionId
    );
  });

  it('restores session ID from sessionStorage', () => {
    const existingId = 'existing-session-123';
    window.sessionStorage.setItem('shiny-ai-session-id', existingId);

    const { result } = renderHook(() => useSession());

    expect(result.current.sessionId).toBe(existingId);
  });

  it('regenerates session ID when requested', () => {
    const { result } = renderHook(() => useSession());
    const firstSessionId = result.current.sessionId;

    act(() => {
      result.current.regenerate();
    });

    expect(result.current.sessionId).not.toBe(firstSessionId);
    expect(result.current.sessionId).toMatch(/^test-session-id-/);
  });

  it('updates sessionStorage when regenerating', () => {
    const { result } = renderHook(() => useSession());

    act(() => {
      result.current.regenerate();
    });

    expect(window.sessionStorage.getItem('shiny-ai-session-id')).toBe(
      result.current.sessionId
    );
  });
});
