import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';

// In test environment, skip rate limiting entirely
if (process.env.NODE_ENV === 'test') {
  const noop: RequestHandler = (_req, _res, next) => next();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).__rateLimitNoop = noop;
}

const isTest = process.env.NODE_ENV === 'test';
const noopMiddleware: RequestHandler = (_req, _res, next) => next();

// Auth endpoints: 10 requests per 15 minutes
export const authLimiter: RequestHandler = isTest ? noopMiddleware : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts, please try again later.' },
});

// General API endpoints: 100 requests per minute
export const apiLimiter: RequestHandler = isTest ? noopMiddleware : rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please slow down.' },
});

// File upload endpoints: 20 requests per hour
export const uploadLimiter: RequestHandler = isTest ? noopMiddleware : rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Upload limit reached, please try again later.' },
});
