import { test, expect } from '@playwright/test';
import { login, USERS, type Role } from './helpers.js';

// ── Login / Logout ──────────────────────────────────────────────────────────

const roleRedirects: Record<Role, RegExp> = {
  admin:          /\/admin/,
  cs_officer:     /\/cs/,
  inspector:      /\/inspector/,
  service_center: /\/service/,
  payment:        /\/monitor/,
};

for (const [role, urlPattern] of Object.entries(roleRedirects) as [Role, RegExp][]) {
  test(`login as ${role} → redirects to correct dashboard`, async ({ page }) => {
    await login(page, role);
    await expect(page).toHaveURL(urlPattern, { timeout: 10_000 });
  });
}

test('login with wrong password → stays on login page', async ({ page }) => {
  await page.goto('/login');
  await page.locator('input[type="email"]').fill(USERS.admin.email);
  await page.locator('input[type="password"]').fill('wrongpassword');
  await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
  // Should remain on /login — never redirect to a dashboard
  await page.waitForTimeout(3_000);
  await expect(page).toHaveURL(/\/login/);
});

test('accessing protected route unauthenticated → redirects to login', async ({ page }) => {
  await page.goto('/cs/inbox');
  await expect(page).toHaveURL(/\/login/, { timeout: 8_000 });
});

test('accessing wrong-role route → unauthorized page or redirect', async ({ page }) => {
  await login(page, 'service_center');
  await page.goto('/cs/inbox');
  // Should redirect to login or unauthorized (not stay on /cs/inbox as an authenticated SC user)
  await expect(page).not.toHaveURL(/\/cs\/inbox/, { timeout: 8_000 });
});
