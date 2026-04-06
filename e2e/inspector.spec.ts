import { test, expect, BrowserContext, Page } from '@playwright/test';
import { authStatePath } from './helpers.js';

let context: BrowserContext;
let page: Page;

test.describe('Inspector — review queue', () => {
  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: authStatePath('inspector') });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('inspector dashboard loads', async () => {
    await page.goto('/inspector');
    await expect(page).toHaveURL(/\/inspector/, { timeout: 10_000 });
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('inspector history page loads', async () => {
    await page.goto('/inspector/history');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('inspector in-service tracking loads', async () => {
    await page.goto('/inspector/in-service');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('reject analytics page loads', async () => {
    await page.goto('/inspector/reject-analytics');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('retroactive approval page loads', async () => {
    await page.goto('/inspector/retroactive');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('SC accounts management page loads', async () => {
    await page.goto('/inspector/sc-accounts');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });
});
