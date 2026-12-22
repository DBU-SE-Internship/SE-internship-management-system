import type { NextFunction, Request, Response } from 'express';
import { ApiResponse } from '../utils/apiResponse';
import { recordSystemAuditLog } from '../utils/auditLogger';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  message?: string;
  limiterName?: string;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
  lastAuditLoggedAt?: number;
}

const AUDIT_LOG_THROTTLE_MS = 60 * 1000;

/**
 * Creates a lightweight in-memory rate limiter middleware for Express routes.
 * Records throttled RATE_LIMIT_TRIGGERED audit events when limits are exceeded.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const store = new Map<string, RateLimitEntry>();
  const message =
    options.message ?? 'Too many requests. Please try again later.';
  const limiterName = options.limiterName ?? 'rate_limiter';

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    if (store.size > 1000) {
      for (const [entryKey, entry] of store.entries()) {
        if (now >= entry.resetAt) {
          store.delete(entryKey);
        }
      }
    }

    const existing = store.get(key);

    if (!existing || now >= existing.resetAt) {
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.max) {
      if (
        !existing.lastAuditLoggedAt ||
        now - existing.lastAuditLoggedAt >= AUDIT_LOG_THROTTLE_MS
      ) {
        existing.lastAuditLoggedAt = now;
        void recordSystemAuditLog({
          action: 'RATE_LIMIT_TRIGGERED',
          outcome: 'FAILURE',
          actorId: req.user?.id ?? null,
          headers: req.headers,
          ipAddress: key,
          metadata: {
            limiter: limiterName,
            path: req.originalUrl,
            method: req.method,
            limit: options.max,
          },
        });
      }

      const retryAfterSeconds = Math.ceil((existing.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(Math.max(retryAfterSeconds, 1)));
      ApiResponse.error(res, 429, 'TOO_MANY_REQUESTS', message);
      return;
    }

    existing.count += 1;
    next();
  };
}

export const apiGlobalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 200,
  limiterName: 'api_global',
  message: 'Too many API requests from this IP. Please slow down and try again.',
});

export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  limiterName: 'auth_login',
  message: 'Too many login attempts. Please wait 15 minutes and try again.',
});

export const passwordResetRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  limiterName: 'auth_password_reset',
  message: 'Too many password reset requests. Please wait 15 minutes and try again.',
});
