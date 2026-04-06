import { test, expect, BrowserContext, Page } from '@playwright/test';
import { authStatePath } from './helpers.js';

let context: BrowserContext;
let page: Page;

test.describe('Payment / Monitor — billing & reports', () => {
  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: authStatePath('payment') });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('payment login redirects to /monitor', async () => {
    await page.goto('/home');
    await expect(page).toHaveURL(/\/monitor/, { timeout: 10_000 });
  });

  test('payment flagging page loads', async () => {
    await page.goto('/monitor/payment');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('reports page loads', async () => {
    await page.goto('/monitor/reports');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('audit log page loads for payment role', async () => {
    await page.goto('/monitor/audit');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('integrations page loads', async () => {
    await page.goto('/monitor/integrations');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });
});
