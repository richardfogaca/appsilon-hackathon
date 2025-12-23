/**
 * Session Manager Tests
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { SessionManager } from '../../src/lib/session/manager';
import { RateLimiter } from '../../src/lib/session/rate-limiter';

describe('SessionManager', () => {
  let manager: SessionManager;

  beforeEach(() => {
    manager = new SessionManager();
  });

  afterEach(() => {
    manager.destroy();
  });

  describe('getOrCreate', () => {
    it('creates a new session if none exists', () => {
      const session = manager.getOrCreate('session-1');

      expect(session).toBeDefined();
      expect(session.id).toBe('session-1');
      expect(session.activeStreamHandler).toBeNull();
    });

    it('returns existing session if already created', () => {
      const session1 = manager.getOrCreate('session-1');
      const session2 = manager.getOrCreate('session-1');

      expect(session1).toBe(session2);
    });

    it('creates separate sessions for different IDs', () => {
      const session1 = manager.getOrCreate('session-1');
      const session2 = manager.getOrCreate('session-2');

      expect(session1).not.toBe(session2);
      expect(session1.id).toBe('session-1');
      expect(session2.id).toBe('session-2');
    });
  });

  describe('get', () => {
    it('returns undefined for non-existent session', () => {
      const session = manager.get('non-existent');

      expect(session).toBeUndefined();
    });

    it('returns session after creation', () => {
      manager.getOrCreate('session-1');
      const session = manager.get('session-1');

      expect(session).toBeDefined();
      expect(session?.id).toBe('session-1');
    });
  });

  describe('cleanup', () => {
    it('removes expired sessions', () => {
      vi.useFakeTimers();

      const session = manager.getOrCreate('session-1');
      session.lastActivity = Date.now() - 31 * 60 * 1000; // 31 minutes ago

      manager.cleanup();

      expect(manager.get('session-1')).toBeUndefined();

      vi.useRealTimers();
    });

    it('keeps active sessions', () => {
      vi.useFakeTimers();

      const session = manager.getOrCreate('session-1');
      session.lastActivity = Date.now() - 10 * 60 * 1000; // 10 minutes ago

      manager.cleanup();

      expect(manager.get('session-1')).toBeDefined();

      vi.useRealTimers();
    });
  });
});

describe('RateLimiter', () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    vi.useFakeTimers();
    limiter = new RateLimiter({ requestsPerMinute: 20 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('allow', () => {
    it('allows requests under the limit', () => {
      for (let i = 0; i < 20; i++) {
        expect(limiter.allow('session-1')).toBe(true);
      }
    });

    it('blocks requests over the limit', () => {
      for (let i = 0; i < 20; i++) {
        limiter.allow('session-1');
      }

      expect(limiter.allow('session-1')).toBe(false);
    });

    it('tracks sessions independently', () => {
      for (let i = 0; i < 20; i++) {
        limiter.allow('session-1');
      }

      expect(limiter.allow('session-1')).toBe(false);
      expect(limiter.allow('session-2')).toBe(true);
    });

    it('resets after window expires', () => {
      for (let i = 0; i < 20; i++) {
        limiter.allow('session-1');
      }

      expect(limiter.allow('session-1')).toBe(false);

      // Advance time by 61 seconds
      vi.advanceTimersByTime(61000);

      expect(limiter.allow('session-1')).toBe(true);
    });
  });

  describe('getRemainingRequests', () => {
    it('returns full limit for new session', () => {
      expect(limiter.getRemainingRequests('session-1')).toBe(20);
    });

    it('decreases after requests', () => {
      for (let i = 0; i < 5; i++) {
        limiter.allow('session-1');
      }

      expect(limiter.getRemainingRequests('session-1')).toBe(15);
    });

    it('returns 0 when limit reached', () => {
      for (let i = 0; i < 20; i++) {
        limiter.allow('session-1');
      }

      expect(limiter.getRemainingRequests('session-1')).toBe(0);
    });
  });

  describe('getResetTime', () => {
    it('returns reset time for session with requests', () => {
      const now = Date.now();
      limiter.allow('session-1');

      const resetTime = limiter.getResetTime('session-1');

      expect(resetTime).toBeGreaterThan(now);
      expect(resetTime).toBeLessThanOrEqual(now + 60000);
    });

    it('returns undefined for session with no requests', () => {
      expect(limiter.getResetTime('session-1')).toBeUndefined();
    });
  });
});
