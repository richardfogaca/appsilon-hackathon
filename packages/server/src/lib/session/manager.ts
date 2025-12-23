/**
 * Session Manager
 *
 * In-memory session storage with TTL cleanup.
 */

import type { StreamHandler } from '../streaming/stream-handler';
import type { Message } from '@/types';

/**
 * Session data structure
 */
export interface Session {
  id: string;
  createdAt: number;
  lastActivity: number;
  activeStreamHandler: StreamHandler | null;
  /** Conversation history for multi-turn context */
  messages: Message[];
}

/**
 * Session Manager Options
 */
export interface SessionManagerOptions {
  /** Session TTL in milliseconds (default: 30 minutes) */
  ttl?: number;
  /** Cleanup interval in milliseconds (default: 5 minutes) */
  cleanupInterval?: number;
}

/**
 * Session Manager
 *
 * Manages in-memory sessions with automatic TTL cleanup.
 */
export class SessionManager {
  private sessions = new Map<string, Session>();
  private cleanupTimer: ReturnType<typeof setInterval> | null = null;
  private readonly ttl: number;

  constructor(options: SessionManagerOptions = {}) {
    this.ttl = options.ttl ?? 30 * 60 * 1000; // 30 minutes
    const cleanupInterval = options.cleanupInterval ?? 5 * 60 * 1000; // 5 minutes

    this.cleanupTimer = setInterval(() => this.cleanup(), cleanupInterval);
  }

  /**
   * Get or create a session
   */
  getOrCreate(sessionId: string): Session {
    let session = this.sessions.get(sessionId);

    if (!session) {
      session = {
        id: sessionId,
        createdAt: Date.now(),
        lastActivity: Date.now(),
        activeStreamHandler: null,
        messages: [],
      };
      this.sessions.set(sessionId, session);
    }

    return session;
  }

  /**
   * Get an existing session
   */
  get(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Update session activity timestamp
   */
  touch(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastActivity = Date.now();
    }
  }

  /**
   * Delete a session
   */
  delete(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  /**
   * Cleanup expired sessions
   */
  cleanup(): void {
    const now = Date.now();

    for (const [id, session] of this.sessions) {
      if (now - session.lastActivity > this.ttl) {
        this.sessions.delete(id);
      }
    }
  }

  /**
   * Get the number of active sessions
   */
  get size(): number {
    return this.sessions.size;
  }

  /**
   * Destroy the session manager (stop cleanup timer)
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    this.sessions.clear();
  }
}

/**
 * Global type declaration for session manager
 * Required to persist singleton across Next.js hot module reloads.
 */
declare global {
  // eslint-disable-next-line no-var
  var __sessionManager: SessionManager | undefined;
}

/**
 * Get or create the shared session manager singleton.
 * Uses globalThis to persist across Next.js module reloads in dev mode.
 */
function getSharedSessionManager(): SessionManager {
  if (!globalThis.__sessionManager) {
    globalThis.__sessionManager = new SessionManager();
  }
  return globalThis.__sessionManager;
}

/**
 * Shared session manager singleton
 * All routes should use this instance to ensure session state is shared.
 * Uses globalThis to survive Next.js hot module replacement.
 */
export const sharedSessionManager = getSharedSessionManager();
