import helmet from 'helmet';
import hpp from 'hpp';
import type { RequestHandler } from 'express';

// Helmet config — CSP relaxed for API-only server (no HTML served)
export const helmetMiddleware: RequestHandler = helmet({
  contentSecurityPolicy: false, // API server — no HTML pages
  crossOriginEmbedderPolicy: false,
});

// HTTP Parameter Pollution prevention
export const hppMiddleware: RequestHandler = hpp();
