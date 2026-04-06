import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import {
  signAccessToken,
  hashToken, generateRefreshToken
} from '../lib/jwt.js';
import { sendSuccess, sendError } from '../lib/response.js';
import { sendPasswordResetEmail } from '../lib/mailer.js';
import { env } from '../env.js';
const router = Router();

async function writeLoginLog(opts: {
  email: string;
  method: 'password' | 'google';
  success: boolean;
  errorMsg?: string;
  userId?: string;
  req: Request;
}) {
  const ip = (opts.req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim()
    ?? opts.req.socket.remoteAddress
    ?? null;
  const ua = opts.req.headers['user-agent'] ?? null;
  await pool.query(
    `INSERT INTO login_logs (email, method, success, error_msg, user_id, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [opts.email, opts.method, opts.success, opts.errorMsg ?? null, opts.userId ?? null, ip, ua]
  ).catch(() => {}); // never crash login flow due to logging
}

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
    id: string; email: string; password_hash: string | null;
    full_name: string; role: string; is_active: boolean; account_expires_at: Date | null;
  }>(
    `SELECT id, email, password_hash, full_name, role, is_active, account_expires_at
     FROM users WHERE email = $1 AND deleted_at IS NULL`,
    [email]
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    await checkAndIncrementFailure(email);
    await writeLoginLog({ email, method: 'password', success: false, errorMsg: 'User not found or inactive', req });
    return sendError(res, 'Invalid credentials', 401);
  }

  if (user.account_expires_at && user.account_expires_at < new Date()) {
    await writeLoginLog({ email, method: 'password', success: false, errorMsg: 'Account expired', userId: user.id, req });
    return sendError(res, 'บัญชีนี้หมดอายุการใช้งานแล้ว กรุณาติดต่อผู้ดูแลระบบ', 403);
  }

  // Google-only accounts have no password_hash — reject gracefully
  if (!user.password_hash) {
    await checkAndIncrementFailure(email);
    await writeLoginLog({ email, method: 'password', success: false, errorMsg: 'Google-only account, no password set', userId: user.id, req });
    return sendError(res, 'This account uses Google login. Please sign in with Google.', 401);
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const blocked = await checkAndIncrementFailure(email);
    await writeLoginLog({ email, method: 'password', success: false, errorMsg: 'Wrong password', userId: user.id, req });
    if (blocked) {
      return sendError(res, 'Too many failed attempts. Please wait 15 minutes.', 429);
    }
    return sendError(res, 'Invalid credentials', 401);
  }

  // Login success — clear failure counter
  await clearFailures(email);
  await writeLoginLog({ email, method: 'password', success: true, userId: user.id, req });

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
    email: string; role: string; is_active: boolean; account_expires_at: Date | null;
  }>(
    `SELECT rt.id, rt.user_id, rt.expires_at, rt.revoked_at,
            u.email, u.role, u.is_active, u.account_expires_at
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

  if (rt.account_expires_at && rt.account_expires_at < now) {
    res.clearCookie('smat_rt', { path: '/api/auth' });
    return sendError(res, 'บัญชีนี้หมดอายุการใช้งานแล้ว', 401);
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

// PATCH /api/auth/me  (update own profile)
router.patch('/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const schema = z.object({
    fullName: z.string().min(1).optional(),
    email:    z.string().email().optional(),
  });
  const result = schema.safeParse(req.body);
  if (!result.success) return sendError(res, 'Validation failed', 400);
  const { fullName, email } = result.data;
  if (!fullName && !email) return sendSuccess(res, { updated: false });

  const sets: string[] = ['updated_at = NOW()'];
  const params: unknown[] = [];
  let idx = 1;
  if (fullName) { sets.push(`full_name = $${idx++}`); params.push(fullName); }
  if (email)    { sets.push(`email     = $${idx++}`); params.push(email); }
  params.push(req.user!.id);

  try {
    const { rows } = await pool.query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${idx} AND deleted_at IS NULL RETURNING id, email, full_name, role`,
      params
    );
    if (!rows[0]) return sendError(res, 'User not found', 404);
    return sendSuccess(res, { updated: true, user: rows[0] });
  } catch (err: unknown) {
    if ((err as { code?: string }).code === '23505') return sendError(res, 'Email already in use', 409);
    throw err;
  }
});

const forgotSchema = z.object({ email: z.string().email() });
const resetSchema  = z.object({ token: z.string().min(1), newPassword: z.string().min(8) });
const googleSchema = z.object({ access_token: z.string().min(1) });

// POST /api/auth/forgot-password
router.post('/forgot-password', validate(forgotSchema), async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };

  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL AND is_active = TRUE',
    [email]
  );

  // Always return success to prevent email enumeration
  if (!rows[0]) return sendSuccess(res, { message: 'If that email exists, a reset link has been sent.' });

  // Invalidate any existing tokens for this user
  await pool.query(
    'UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = $1 AND used_at IS NULL',
    [rows[0].id]
  );

  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await pool.query(
    'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [rows[0].id, tokenHash, expiresAt]
  );

  const baseUrl = env.CLIENT_URL.split(',')[0].trim();
  const resetLink = `${baseUrl}/reset-password?token=${token}`;
  await sendPasswordResetEmail(email, resetLink);

  return sendSuccess(res, { message: 'If that email exists, a reset link has been sent.' });
});

// POST /api/auth/reset-password
router.post('/reset-password', validate(resetSchema), async (req: Request, res: Response) => {
  const { token, newPassword } = req.body as { token: string; newPassword: string };

  const tokenHash = hashToken(token);
  const { rows } = await pool.query<{
    id: string; user_id: string; expires_at: Date; used_at: Date | null;
  }>(
    'SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = $1',
    [tokenHash]
  );

  const rec = rows[0];
  if (!rec || rec.used_at || rec.expires_at < new Date()) {
    return sendError(res, 'Invalid or expired reset token', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, rec.user_id]);
    await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [rec.id]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  return sendSuccess(res, { message: 'Password reset successful. You can now log in.' });
});

// POST /api/auth/google/verify
router.post('/google/verify', validate(googleSchema), async (req: Request, res: Response) => {
  if (!env.GOOGLE_CLIENT_ID) return sendError(res, 'Google login is not configured', 503);

  const { access_token } = req.body as { access_token: string };

  let googleSub: string;
  let googleEmail: string;
  try {
    const resp = await fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!resp.ok) {
      await writeLoginLog({ email: '(google)', method: 'google', success: false, errorMsg: `Google userinfo returned ${resp.status}`, req });
      return sendError(res, 'Invalid Google token', 401);
    }
    const info = await resp.json() as { id?: string; email?: string };
    if (!info.email || !info.id) {
      await writeLoginLog({ email: '(google)', method: 'google', success: false, errorMsg: 'Missing id or email in Google payload', req });
      return sendError(res, 'Invalid Google token payload', 401);
    }
    googleSub   = info.id;
    googleEmail = info.email;
  } catch (err) {
    await writeLoginLog({ email: '(google)', method: 'google', success: false, errorMsg: String(err), req });
    return sendError(res, 'Invalid Google token', 401);
  }

  const { rows } = await pool.query<{
    id: string; email: string; full_name: string; role: string; is_active: boolean;
  }>(
    'SELECT id, email, full_name, role, is_active FROM users WHERE email = $1 AND deleted_at IS NULL',
    [googleEmail]
  );

  const user = rows[0];
  if (!user) {
    await writeLoginLog({ email: googleEmail, method: 'google', success: false, errorMsg: 'No matching account in DB', req });
    return sendError(res, 'No account found for this Google account. Please contact Admin.', 403);
  }
  if (!user.is_active) {
    await writeLoginLog({ email: googleEmail, method: 'google', success: false, errorMsg: 'Account is disabled', userId: user.id, req });
    return sendError(res, 'Account is disabled', 403);
  }

  // Link google_id on first Google login
  await pool.query(
    `UPDATE users SET google_id = $1, last_login_at = NOW()
     WHERE id = $2 AND (google_id IS NULL OR google_id = $1)`,
    [googleSub, user.id]
  );

  const tokenPayload = { sub: user.id, email: user.email, role: user.role };
  const accessToken  = signAccessToken(tokenPayload);
  const rawRefresh   = generateRefreshToken();
  const refreshHash  = hashToken(rawRefresh);
  const expiresAt    = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, refreshHash, expiresAt]
  );

  res.cookie('smat_rt', rawRefresh, COOKIE_OPTS);

  await writeLoginLog({ email: user.email, method: 'google', success: true, userId: user.id, req });

  return sendSuccess(res, {
    accessToken,
    user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
  });
});

export default router;
