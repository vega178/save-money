import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';

const MAX_FAILURES  = 5;           // Failed attempts before lockout
const WINDOW_MS     = 15 * 60_000; // 15-minute rolling window

interface AttemptRecord {
  count:     number;
  lockedAt:  number | null; // epoch ms when account was locked
  windowStart: number;      // epoch ms when the current window started
}

/**
 * LoginAuditService
 *
 * Tracks failed login attempts per username and locks an account for
 * WINDOW_MS after MAX_FAILURES consecutive failures in that same window.
 *
 * All auth events are structured-logged via NestJS Logger so they can be
 * forwarded to any log aggregator (CloudWatch, Datadog, Loki, etc.)
 * using a JSON transport in production.
 *
 * NOTE: The attempt store is in-process memory. For a multi-instance
 * deployment swap the Map for a Redis store (e.g. @nestjs/cache-manager
 * backed by ioredis).
 */
@Injectable()
export class LoginAuditService {
  private readonly logger = new Logger('AuthAudit');
  private readonly attempts = new Map<string, AttemptRecord>();

  // ── Public API ──────────────────────────────────────────────────────────────

  /**
   * Call BEFORE credential validation.
   * Throws 401 with a generic message if the account is currently locked.
   */
  assertNotLocked(username: string, ip: string): void {
    const record = this.attempts.get(username);
    if (!record?.lockedAt) return;

    const elapsed = Date.now() - record.lockedAt;
    if (elapsed < WINDOW_MS) {
      const remainingMin = Math.ceil((WINDOW_MS - elapsed) / 60_000);
      this.logger.warn(
        JSON.stringify({
          event:   'LOGIN_BLOCKED',
          username,
          ip,
          reason:  'account_locked',
          remainingMin,
        }),
      );
      throw new UnauthorizedException(
        `Account is temporarily locked. Try again in ${remainingMin} minute(s).`,
      );
    }

    // Lock window expired — clear the record
    this.attempts.delete(username);
  }

  /** Call on a successful login. Clears the failure counter and writes an audit log. */
  recordSuccess(username: string, ip: string): void {
    this.attempts.delete(username);
    this.logger.log(
      JSON.stringify({ event: 'LOGIN_SUCCESS', username, ip }),
    );
  }

  /**
   * Call on a failed login. Increments the failure counter and locks the
   * account if MAX_FAILURES is reached. Writes an audit log either way.
   */
  recordFailure(username: string, ip: string): void {
    const now = Date.now();
    let record = this.attempts.get(username);

    if (!record || now - record.windowStart > WINDOW_MS) {
      // Start a fresh window
      record = { count: 0, lockedAt: null, windowStart: now };
    }

    record.count += 1;

    if (record.count >= MAX_FAILURES && !record.lockedAt) {
      record.lockedAt = now;
      this.logger.warn(
        JSON.stringify({
          event:   'ACCOUNT_LOCKED',
          username,
          ip,
          failureCount: record.count,
          lockDurationMin: WINDOW_MS / 60_000,
        }),
      );
    } else {
      this.logger.warn(
        JSON.stringify({
          event:        'LOGIN_FAILURE',
          username,
          ip,
          failureCount: record.count,
          remaining:    MAX_FAILURES - record.count,
        }),
      );
    }

    this.attempts.set(username, record);
  }

  /** Structured log for a JWT validation failure (expired / tampered token). */
  recordTokenFailure(ip: string, reason: string): void {
    this.logger.warn(
      JSON.stringify({ event: 'TOKEN_INVALID', ip, reason }),
    );
  }
}
