import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import {
  signAccessToken,
  hashToken, generateRefreshToken
} from '../lib/jwt.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { env } from '../env.js';
const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const COOKIE_OPTS = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILURES = 15;           // max failed attempts per email per window

async function checkAndIncrementFailure(email: string): Promise<boolean> {
  if (process.env.NODE_ENV === 'test') return false; // skip in tests
  const key = `login_fail:${email.toLowerCase().trim()}`;
  const now = new Date();
  const windowStart = new Date(now.getTime() - WINDOW_MS);
  try {
    const { rows } = await pool.query<{ count: number }>(
      `INSERT INTO rate_limits (key, count, window_start, updated_at)
       VALUES ($1, 1, $2, $2)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.window_start < $3 THEN 1 ELSE rate_limits.count + 1 END,
         window_start = CASE WHEN rate_limits.window_start < $3 THEN $2 ELSE rate_limits.window_start END,
         updated_at = $2
       RETURNING count`,
      [key, now, windowStart]
    );
    return (rows[0]?.count ?? 1) > MAX_FAILURES;
  } catch { return false; }
}

async function clearFailures(email: string): Promise<void> {
  const key = `login_fail:${email.toLowerCase().trim()}`;
  await pool.query('DELETE FROM rate_limits WHERE key = $1', [key]).catch(() => {});
}

// POST /api/auth/login
router.post('/login', validate(loginSchema), async (req: Request, res: Response) => {
  const { email, password } = req.body as { email: string; password: string };

  const { rows } = await pool.query<{
    id: string; email: string; password_hash: string;
    full_name: string; role: string; is_active: boolean;
  }>(
    `SELECT id, email, password_hash, full_name, role, is_active
     FROM users WHERE email = $1 AND deleted_at IS NULL`,
    [email]
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    await checkAndIncrementFailure(email);
    return sendError(res, 'Invalid credentials', 401);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const blocked = await checkAndIncrementFailure(email);
    if (blocked) {
      return sendError(res, 'Too many failed attempts. Please wait 15 minutes.', 429);
    }
    return sendError(res, 'Invalid credentials', 401);
  }

  // Login success — clear failure counter
  await clearFailures(email);

  // Update last login
  await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  const tokenPayload = { sub: user.id, email: user.email, role: user.role };
  const accessToken = signAccessToken(tokenPayload);

  const rawRefresh = generateRefreshToken();
  const refreshHash = hashToken(rawRefresh);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, refreshHash, expiresAt]
  );

  res.cookie('smat_rt', rawRefresh, COOKIE_OPTS);

  return sendSuccess(res, {
    accessToken,
    user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
  });
});

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response) => {
  const rawRefresh = req.cookies?.smat_rt;
  if (!rawRefresh) return sendError(res, 'No refresh token', 401);

  // Refresh token is a random hex string (not JWT) — validate via DB only
  const hash = hashToken(rawRefresh);
  const { rows } = await pool.query<{
    id: string; user_id: string; expires_at: Date; revoked_at: Date | null;
    email: string; role: string; is_active: boolean;
  }>(
    `SELECT rt.id, rt.user_id, rt.expires_at, rt.revoked_at,
            u.email, u.role, u.is_active
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     WHERE rt.token_hash = $1`,
    [hash]
  );

  const rt = rows[0];
  const now = new Date();
  if (!rt || rt.revoked_at || !rt.is_active || rt.expires_at < now) {
    res.clearCookie('smat_rt', { path: '/api/auth' });
    return sendError(res, 'Session expired, please log in again', 401);
  }

  // Rotate: revoke old, issue new
  await pool.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [rt.id]);

  const newRaw = generateRefreshToken();
  const newHash = hashToken(newRaw);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [rt.user_id, newHash, expiresAt]
  );

  const tokenPayload = { sub: rt.user_id, email: rt.email, role: rt.role };
  const accessToken = signAccessToken(tokenPayload);
  res.cookie('smat_rt', newRaw, COOKIE_OPTS);

  return sendSuccess(res, { accessToken });
});

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  const rawRefresh = req.cookies?.smat_rt;
  if (rawRefresh) {
    const hash = hashToken(rawRefresh);
    await pool.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
      [hash]
    );
  }
  res.clearCookie('smat_rt', { path: '/api/auth' });
  return sendSuccess(res, { message: 'Logged out' });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query<{
    id: string; email: string; full_name: string; role: string; department: string | null; mfa_enabled: boolean;
  }>(
    `SELECT id, email, full_name, role, department, mfa_enabled
     FROM users WHERE id = $1 AND deleted_at IS NULL`,
    [req.user!.id]
  );
  if (!rows[0]) return sendError(res, 'User not found', 404);
  return sendSuccess(res, rows[0]);
});

export default router;
