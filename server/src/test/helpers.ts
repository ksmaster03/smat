import request from 'supertest';
import type { Express } from 'express';

export interface LoginResult {
  token: string;
  cookie: string;
}

const CREDENTIALS: Record<string, { email: string; password: string }> = {
  admin:          { email: 'admin@smat.co.th',     password: 'Admin@1234' },
  cs_officer:     { email: 'cs@smat.co.th',        password: 'Test@1234' },
  inspector:      { email: 'inspector@smat.co.th', password: 'Test@1234' },
  service_center: { email: 'service@smat.co.th',   password: 'Test@1234' },
  payment:        { email: 'payment@smat.co.th',   password: 'Test@1234' },
};

export async function loginAs(app: Express, role: string): Promise<LoginResult> {
  const creds = CREDENTIALS[role];
  if (!creds) throw new Error(`Unknown role: ${role}`);

  const res = await request(app)
    .post('/api/auth/login')
    .send(creds);

  if (res.status !== 200) {
    throw new Error(`Login failed for role=${role}: ${res.status} ${JSON.stringify(res.body)}`);
  }

  const token: string = res.body.data.accessToken;
  const cookieHeader = res.headers['set-cookie'];
  const cookie = Array.isArray(cookieHeader) ? cookieHeader.join('; ') : (cookieHeader ?? '');

  return { token, cookie };
}
