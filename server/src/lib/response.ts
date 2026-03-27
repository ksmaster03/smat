import type { Response } from 'express';

export const sendSuccess = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

export const sendError = (res: Response, message: string, status = 400, details?: unknown) =>
  res.status(status).json({ success: false, error: message, ...(details ? { details } : {}) });
