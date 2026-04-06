import { test, expect, BrowserContext, Page } from '@playwright/test';
import { authStatePath } from './helpers.js';

let context: BrowserContext;
let page: Page;

test.describe('CS Officer — Work Order workflow', () => {
  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: authStatePath('cs_officer') });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('CS inbox loads', async () => {
    await page.goto('/cs/inbox');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('CS can navigate to create WO page', async () => {
    await page.goto('/cs/create');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('CS Kanban board loads', async () => {
    await page.goto('/cs/kanban');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('CS track WO page loads', async () => {
    await page.goto('/cs/track');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('CS history page loads', async () => {
    await page.goto('/cs/history');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('CS loaner car page loads', async () => {
    await page.goto('/cs/loaner');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });
});
