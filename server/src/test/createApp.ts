/**
 * Creates an Express app for testing without calling listen() or initSocket().
 * Import this in tests instead of index.ts.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { helmetMiddleware, hppMiddleware } from '../middleware/security.js';
import { authLimiter, apiLimiter, uploadLimiter } from '../middleware/rateLimit.js';
import authRouter          from '../routes/auth.js';
import usersRouter         from '../routes/users.js';
import workOrdersRouter    from '../routes/workorders.js';
import quotationsRouter    from '../routes/quotations.js';
import masterPartsRouter   from '../routes/masterParts.js';
import jobSummariesRouter  from '../routes/jobSummaries.js';
import billingRouter       from '../routes/billing.js';
import waitingPartsRouter  from '../routes/waitingParts.js';
import uploadsRouter       from '../routes/uploads.js';
import messagesRouter      from '../routes/messages.js';
import notificationsRouter from '../routes/notifications.js';
import serviceCentersRouter from '../routes/serviceCenters.js';
import jobTypesRouter      from '../routes/jobTypes.js';
import auditRouter         from '../routes/audit.js';
import roiRouter           from '../routes/roi.js';
import webhooksRouter      from '../routes/webhooks.js';
import integrationsRouter  from '../routes/integrations.js';
import pdfRouter           from '../routes/pdf.js';
import reportsRouter       from '../routes/reports.js';
import loanerCarsRouter    from '../routes/loanerCars.js';
import apiKeysRouter            from '../routes/apiKeys.js';
import publicRegistrationRouter from '../routes/publicRegistration.js';
import { pool }            from '../db/pool.js';
import { sendError }       from '../lib/response.js';

export function createTestApp() {
  const app = express();

  // Security middleware
  app.use(helmetMiddleware);
  app.use(hppMiddleware);

  app.use(cors({ origin: '*', credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  // Rate limiters (no-op in test env, see rateLimit.ts)
  app.use('/api/auth',    authLimiter);
  app.use('/api/uploads', uploadLimiter);
  app.use('/api',         apiLimiter);

  // Routes
  app.use('/api/auth',            authRouter);
  app.use('/api/users',           usersRouter);
  app.use('/api/work-orders',     workOrdersRouter);
  app.use('/api/quotations',      quotationsRouter);
  app.use('/api/master-parts',    masterPartsRouter);
  app.use('/api/job-summaries',   jobSummariesRouter);
  app.use('/api/billing',         billingRouter);
  app.use('/api/waiting-parts',   waitingPartsRouter);
  app.use('/api/uploads',         uploadsRouter);
  app.use('/api/messages',        messagesRouter);
  app.use('/api/notifications',   notificationsRouter);
  app.use('/api/service-centers', serviceCentersRouter);
  app.use('/api/job-types',       jobTypesRouter);
  app.use('/api/audit',           auditRouter);
  app.use('/api/roi',             roiRouter);
  app.use('/api/webhooks',        webhooksRouter);
  app.use('/api/integrations',    integrationsRouter);
  app.use('/api/pdf',             pdfRouter);
  app.use('/api/reports',         reportsRouter);
  app.use('/api/loaner-cars',     loanerCarsRouter);
  app.use('/api/api-keys',        apiKeysRouter);
  app.use('/api/public',          publicRegistrationRouter);

  app.get('/api/health', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok', db: 'connected', ts: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: 'error', db: 'disconnected' });
    }
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    sendError(res, 'Internal server error', 500);
  });

  return app;
}
