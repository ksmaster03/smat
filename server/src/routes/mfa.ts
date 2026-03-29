import { Router, type Response } from 'express';
import { z } from 'zod';
import { generateSecret, verify as verifyOtp, generateURI } from 'otplib';
import qrcode from 'qrcode';
import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { sendSuccess, sendError } from '../lib/response.js';

const router = Router();
router.use(requireAuth);

// POST /api/mfa/setup — generate TOTP secret and QR code
router.post('/setup', async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const email  = req.user!.email;

  // Check if MFA already enabled
  const { rows } = await pool.query<{ mfa_enabled: boolean }>(
    'SELECT mfa_enabled FROM users WHERE id = $1',
    [userId]
  );
  if (rows[0]?.mfa_enabled) return sendError(res, 'MFA is already enabled', 409);

  const secret  = generateSecret();
  const otpauth = generateURI({ secret, label: email, issuer: 'SMAT Portal' });
  const qrDataUrl = await qrcode.toDataURL(otpauth);

  // Store pending secret (not yet verified)
  await pool.query('UPDATE users SET mfa_pending_secret = $1 WHERE id = $2', [secret, userId]);

  return sendSuccess(res, { secret, qrDataUrl, otpauth });
});

// POST /api/mfa/enable — verify TOTP code and activate MFA
const enableSchema = z.object({ token: z.string().length(6).regex(/^\d+$/) });
router.post('/enable', validate(enableSchema), async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { token } = req.body as { token: string };

  const { rows } = await pool.query<{ mfa_pending_secret: string | null; mfa_enabled: boolean }>(
    'SELECT mfa_pending_secret, mfa_enabled FROM users WHERE id = $1',
    [userId]
  );
  const user = rows[0];
  if (!user?.mfa_pending_secret) return sendError(res, 'กรุณาเริ่มต้นการตั้งค่า MFA ก่อน', 400);
  if (user.mfa_enabled) return sendError(res, 'MFA เปิดใช้งานแล้ว', 409);

  const isValid = verifyOtp({ token, secret: user.mfa_pending_secret });
  if (!isValid) return sendError(res, 'รหัส OTP ไม่ถูกต้อง กรุณาลองใหม่', 401);

  await pool.query(
    'UPDATE users SET mfa_enabled = TRUE, totp_secret = mfa_pending_secret, mfa_pending_secret = NULL, updated_at = NOW() WHERE id = $1',
    [userId]
  );

  return sendSuccess(res, { message: 'เปิดใช้งาน MFA สำเร็จ' });
});

// POST /api/mfa/disable — disable MFA (requires current password)
const disableSchema = z.object({ password: z.string().min(1) });
router.post('/disable', validate(disableSchema), async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { password } = req.body as { password: string };

  const { rows } = await pool.query<{ password_hash: string | null; mfa_enabled: boolean }>(
    'SELECT password_hash, mfa_enabled FROM users WHERE id = $1',
    [userId]
  );
  const user = rows[0];
  if (!user?.mfa_enabled) return sendError(res, 'MFA ไม่ได้เปิดใช้งาน', 400);
  if (!user.password_hash) return sendError(res, 'บัญชีนี้ใช้ Google login ไม่มีรหัสผ่าน', 400);

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return sendError(res, 'รหัสผ่านไม่ถูกต้อง', 401);

  await pool.query(
    'UPDATE users SET mfa_enabled = FALSE, totp_secret = NULL, mfa_pending_secret = NULL, updated_at = NOW() WHERE id = $1',
    [userId]
  );

  return sendSuccess(res, { message: 'ปิดใช้งาน MFA สำเร็จ' });
});

// GET /api/mfa/status — get current user MFA status
router.get('/status', async (req: AuthRequest, res: Response) => {
  const { rows } = await pool.query<{ mfa_enabled: boolean }>(
    'SELECT mfa_enabled FROM users WHERE id = $1',
    [req.user!.id]
  );
  return sendSuccess(res, { mfa_enabled: rows[0]?.mfa_enabled ?? false });
});

export default router;
