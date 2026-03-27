import { createHmac, timingSafeEqual } from 'crypto';
import { pool } from '../db/pool.js';

/**
 * Verify Salesforce webhook HMAC-SHA256 signature.
 * Salesforce sends the raw payload hash as hex in X-Salesforce-Signature.
 */
export function verifySalesforceSignature(payload: string, sig: string, secret: string): boolean {
  try {
    const expected = createHmac('sha256', secret).update(payload).digest('hex');
    const expectedBuf = Buffer.from(expected, 'hex');
    const sigBuf = Buffer.from(sig, 'hex');
    if (expectedBuf.length !== sigBuf.length) return false;
    return timingSafeEqual(expectedBuf, sigBuf);
  } catch {
    return false;
  }
}

/**
 * Verify BillOne webhook HMAC-SHA256 signature.
 * BillOne sends base64-encoded HMAC-SHA256 in X-BillOne-Signature.
 */
export function verifyBillOneSignature(payload: string, sig: string, secret: string): boolean {
  try {
    const expected = createHmac('sha256', secret).update(payload).digest('base64');
    const expectedBuf = Buffer.from(expected, 'base64');
    const sigBuf = Buffer.from(sig, 'base64');
    if (expectedBuf.length !== sigBuf.length) return false;
    return timingSafeEqual(expectedBuf, sigBuf);
  } catch {
    return false;
  }
}

interface IntegrationLogData {
  integration: string;
  direction: 'inbound' | 'outbound';
  endpoint: string;
  payload?: unknown;
  response?: unknown;
  statusCode?: number;
  durationMs?: number;
  success: boolean;
}

/**
 * Insert a row into integration_logs for audit/traceability.
 */
export async function logIntegration(data: IntegrationLogData): Promise<void> {
  await pool.query(
    `INSERT INTO integration_logs
       (integration, direction, endpoint, payload, response, status_code, duration_ms, success)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      data.integration,
      data.direction,
      data.endpoint,
      data.payload !== undefined ? JSON.stringify(data.payload) : null,
      data.response !== undefined ? JSON.stringify(data.response) : null,
      data.statusCode ?? null,
      data.durationMs ?? null,
      data.success,
    ]
  );
}
