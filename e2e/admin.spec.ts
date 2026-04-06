import { test, expect, BrowserContext, Page } from '@playwright/test';
import { authStatePath } from './helpers.js';

let context: BrowserContext;
let page: Page;

test.describe('Admin — user & master data management', () => {
  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: authStatePath('admin') });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('admin login redirects to admin area', async () => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/admin/, { timeout: 10_000 });
  });

  test('user management page loads', async () => {
    await page.goto('/admin/users');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('master parts page loads', async () => {
    await page.goto('/admin/master/parts');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('service centers admin page loads', async () => {
    await page.goto('/admin/master/centers');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('audit log page loads', async () => {
    await page.goto('/admin/audit');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('ROI dashboard loads', async () => {
    await page.goto('/admin/roi');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });
});
