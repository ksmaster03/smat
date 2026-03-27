import { pool } from '../db/pool.js';
import type { Request } from 'express';
import type { AuthRequest } from '../middleware/auth.js';

export async function writeAudit(
  req: AuthRequest | Request,
  action: string,
  entityType?: string,
  entityId?: string,
  description?: string
): Promise<void> {
  const user = (req as AuthRequest).user;
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim()
    ?? req.socket.remoteAddress
    ?? null;
  const ua = req.headers['user-agent'] ?? null;

  await pool.query(
    `INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, description, ip_address, user_agent)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [user?.id ?? null, user?.email ?? null, action,
     entityType ?? null, entityId ?? null, description ?? null, ip, ua]
  ).catch(() => {/* never let audit failure crash the request */});
}
