/**
 * Rate Limiter
 *
 * Per-session rate limiting using sliding window.
 */

/**
 * Rate limiter configuration
 */
export interface RateLimiterConfig {
  /** Maximum requests per minute per session */
  requestsPerMinute: number;
}

/**
 * Rate Limiter
 *
 * Implements sliding window rate limiting per session.
 */
export class RateLimiter {
  private requests = new Map<string, number[]>();
  private readonly requestsPerMinute: number;
  private readonly windowMs = 60000; // 1 minute

  constructor(config: RateLimiterConfig) {
    this.requestsPerMinute = config.requestsPerMinute;
  }

  /**
   * Check if a request is allowed and record it if so
   */
  allow(sessionId: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    let timestamps = this.requests.get(sessionId) ?? [];

    // Remove expired timestamps
    timestamps = timestamps.filter((t) => t > windowStart);

    if (timestamps.length >= this.requestsPerMinute) {
      this.requests.set(sessionId, timestamps);
      return false;
    }

    timestamps.push(now);
    this.requests.set(sessionId, timestamps);

    return true;
  }

  /**
   * Get remaining requests for a session
   */
  getRemainingRequests(sessionId: string): number {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    const timestamps = this.requests.get(sessionId) ?? [];
    const recentCount = timestamps.filter((t) => t > windowStart).length;

    return Math.max(0, this.requestsPerMinute - recentCount);
  }

  /**
   * Get the reset time for a session (when the oldest request expires)
   */
  getResetTime(sessionId: string): number | undefined {
    const timestamps = this.requests.get(sessionId);

    if (!timestamps || timestamps.length === 0) {
      return undefined;
    }

    const now = Date.now();
    const windowStart = now - this.windowMs;
    const validTimestamps = timestamps.filter((t) => t > windowStart);

    if (validTimestamps.length === 0) {
      return undefined;
    }

    // The reset time is when the oldest valid request expires
    const oldestTimestamp = Math.min(...validTimestamps);
    return oldestTimestamp + this.windowMs;
  }

  /**
   * Clear rate limit data for a session
   */
  clear(sessionId: string): void {
    this.requests.delete(sessionId);
  }

  /**
   * Clear all rate limit data
   */
  clearAll(): void {
    this.requests.clear();
  }
}
