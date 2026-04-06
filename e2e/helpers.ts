import { Page, expect, BrowserContext } from '@playwright/test';
import path from 'path';

export const USERS = {
  admin:          { email: 'admin@smat.co.th',     password: 'Admin@1234' },
  cs_officer:     { email: 'cs@smat.co.th',        password: 'Test@1234' },
  inspector:      { email: 'inspector@smat.co.th', password: 'Test@1234' },
  service_center: { email: 'service@smat.co.th',   password: 'Test@1234' },
  payment:        { email: 'payment@smat.co.th',   password: 'Test@1234' },
} as const;

export type Role = keyof typeof USERS;

/** Path to the saved auth storage state for a given role */
export function authStatePath(role: Role): string {
  return path.join('e2e', '.auth', `${role}.json`);
}

/**
 * Login by filling the form on /login.
 * Only used in global setup and for auth-specific tests.
 */
export async function login(page: Page, role: Role) {
  const { email, password } = USERS[role];
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
  // Wait for redirect away from /login
  await expect(page).not.toHaveURL(/\/login/, { timeout: 15_000 });
}
