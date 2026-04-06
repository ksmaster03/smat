import helmet from 'helmet';
import hpp from 'hpp';
import type { RequestHandler } from 'express';

// Helmet config — CSP relaxed for API-only server (no HTML served)
// crossOriginOpenerPolicy must be false to allow Google OAuth popup postMessage
export const helmetMiddleware: RequestHandler = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
});

// HTTP Parameter Pollution prevention
export const hppMiddleware: RequestHandler = hpp();
