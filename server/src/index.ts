import 'dotenv/config';
import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import pino from 'pino';
import { env } from './env.js';
import { pool } from './db/pool.js';
import { initSocket } from './lib/socket.js';
import { helmetMiddleware, hppMiddleware } from './middleware/security.js';
import { apiLimiter, uploadLimiter } from './middleware/rateLimit.js';
import authRouter          from './routes/auth.js';
import usersRouter         from './routes/users.js';
import workOrdersRouter    from './routes/workorders.js';
import quotationsRouter    from './routes/quotations.js';
import masterPartsRouter   from './routes/masterParts.js';
import jobSummariesRouter  from './routes/jobSummaries.js';
import billingRouter       from './routes/billing.js';
import waitingPartsRouter  from './routes/waitingParts.js';
import uploadsRouter       from './routes/uploads.js';
import messagesRouter      from './routes/messages.js';
import notificationsRouter from './routes/notifications.js';
import serviceCentersRouter from './routes/serviceCenters.js';
import jobTypesRouter      from './routes/jobTypes.js';
import auditRouter         from './routes/audit.js';
import roiRouter           from './routes/roi.js';
import webhooksRouter      from './routes/webhooks.js';
import integrationsRouter  from './routes/integrations.js';
import pdfRouter           from './routes/pdf.js';
import aiAnalysisRouter    from './routes/aiAnalysis.js';
import badgesRouter        from './routes/badges.js';
import mfaRouter           from './routes/mfa.js';
import systemConfigRouter  from './routes/systemConfig.js';
import loginLogsRouter     from './routes/loginLogs.js';
import publicRegistrationRouter from './routes/publicRegistration.js';
import { sendError } from './lib/response.js';

const logger = pino({ level: env.NODE_ENV === 'production' ? 'info' : 'debug' });
const app = express();
const httpServer = createServer(app);

// Trust Cloudflare / reverse proxy — required for rate-limit X-Forwarded-For
app.set('trust proxy', 1);

initSocket(httpServer, env.CLIENT_URL);

// Security middleware — applied before all routes
app.use(helmetMiddleware);
app.use(hppMiddleware);

app.use((pinoHttp as unknown as (opts: object) => express.RequestHandler)({ logger }));
const allowedOrigins = env.CLIENT_URL.split(',').map(s => s.trim());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Tiered rate limits (auth login uses DB-backed limiter in auth.ts)
app.use('/api/uploads', uploadLimiter);
app.use('/api',         apiLimiter);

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
app.use('/api/ai',             aiAnalysisRouter);
app.use('/api/badges',         badgesRouter);
app.use('/api/mfa',            mfaRouter);
app.use('/api/system-config',  systemConfigRouter);
app.use('/api/login-logs',     loginLogsRouter);
app.use('/api/public',         publicRegistrationRouter);

app.get('/api/health', async (_req, res) => {
  const mem = process.memoryUsage();
  try {
    const t0 = Date.now();
    await pool.query('SELECT 1');
    const dbLatencyMs = Date.now() - t0;
    res.json({
      status: 'ok',
      db: { connected: true, latencyMs: dbLatencyMs },
      uptime: Math.floor(process.uptime()),
      memory: {
        heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
        rssMb: Math.round(mem.rss / 1024 / 1024),
      },
      ts: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: 'error',
      db: { connected: false },
      uptime: Math.floor(process.uptime()),
      ts: new Date().toISOString(),
    });
  }
});

// Serve React client (production build)
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');
app.use(express.static(clientDist));
app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(err);
  sendError(res, 'Internal server error', 500);
});

httpServer.listen(env.PORT, () => {
  logger.info(`SMAT API + WebSocket running on http://localhost:${env.PORT}`);
});
