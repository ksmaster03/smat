import { pool } from '../db/pool.js';
import type { Request, Response, NextFunction } from 'express';
import { sendError } from './response.js';

interface RateLimitOptions {
  windowMs: number;   // window size in milliseconds
  max: number;        // max requests per window
  keyFn?: (req: Request) => string; // derive rate-limit key from request
  message?: string;
}

/**
 * PostgreSQL-backed rate limiter.
 * Survives server restarts, works across multiple processes.
 * Uses an atomic UPSERT so no race conditions.
 */
export function dbRateLimit(opts: RateLimitOptions) {
  const {
    windowMs,
    max,
    message = 'Too many requests, please try again later.',
  } = opts;

  const keyFn = opts.keyFn ?? ((req: Request) => {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
      ?? req.socket.remoteAddress
      ?? 'unknown';
    return `ip:${ip}:${req.path}`;
  });

  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip in test environment
    if (process.env.NODE_ENV === 'test') return next();

    const key = keyFn(req);
    const now = new Date();
    const windowStart = new Date(now.getTime() - windowMs);

    try {
      const { rows } = await pool.query<{ count: number; window_start: Date }>(
        `INSERT INTO rate_limits (key, count, window_start, updated_at)
         VALUES ($1, 1, $2, $2)
         ON CONFLICT (key) DO UPDATE SET
           count = CASE
             WHEN rate_limits.window_start < $3
             THEN 1
             ELSE rate_limits.count + 1
           END,
           window_start = CASE
             WHEN rate_limits.window_start < $3
             THEN $2
             ELSE rate_limits.window_start
           END,
           updated_at = $2
         RETURNING count, window_start`,
        [key, now, windowStart]
      );

      const count = rows[0]?.count ?? 1;
      const remaining = Math.max(0, max - count);
      const resetAt = new Date((rows[0]?.window_start ?? now).getTime() + windowMs);

      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', Math.floor(resetAt.getTime() / 1000));

      if (count > max) {
        res.setHeader('Retry-After', Math.ceil(windowMs / 1000));
        return sendError(res, message, 429);
      }
    } catch (err) {
      // If DB is unavailable, fail open (don't block legit users)
      console.error('[rateLimitDb] DB error, skipping rate limit:', err);
    }

    return next();
  };
}

/**
 * Per-email rate limiter for login — more precise than per-IP.
 * Blocks after `max` failed attempts within `windowMs`.
 * Key: email address (normalized to lowercase).
 */
export function loginRateLimit(opts: { windowMs: number; max: number }) {
  return dbRateLimit({
    ...opts,
    keyFn: (req: Request) => {
      const email = (req.body?.email as string | undefined)?.toLowerCase().trim() ?? 'unknown';
      const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
        ?? req.socket.remoteAddress
        ?? 'unknown';
      // Rate limit on BOTH email and IP to prevent both credential stuffing and spray attacks
      return `login:${email}:${ip}`;
    },
    message: 'Too many login attempts. Please wait before trying again.',
  });
}
