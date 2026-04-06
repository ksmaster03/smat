import { test, expect, BrowserContext, Page } from '@playwright/test';
import { authStatePath } from './helpers.js';

let context: BrowserContext;
let page: Page;

test.describe('Service Center — pages load', () => {
  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ storageState: authStatePath('service_center') });
    page = await context.newPage();
  });

  test.afterAll(async () => {
    await context.close();
  });

  test('submit QT page loads — heading visible', async () => {
    await page.goto('/service/submit-qt');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('normal QT form has WO search box', async () => {
    await page.goto('/service/submit-qt');
    // The normal QT form has a WO search input placeholder
    await expect(
      page.getByPlaceholder(/WO|ทะเบียน|ลูกค้า/i).first()
    ).toBeVisible({ timeout: 10_000 });
  });

  test('urgent QT tab switches to plate input', async () => {
    await page.goto('/service/submit-qt');
    // Click the urgent mode button
    await page.getByText('เร่งด่วน (ไม่มี WO)').click();
    // Plate input becomes visible (placeholder "เช่น กข 1234")
    await expect(
      page.getByPlaceholder(/กข|plate|ทะเบียน/i)
    ).toBeVisible({ timeout: 8_000 });
  });

  test('job summary form loads', async () => {
    await page.goto('/service/summary');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('billing form loads', async () => {
    await page.goto('/service/billing');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('waiting parts form loads', async () => {
    await page.goto('/service/waiting');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });

  test('service history loads', async () => {
    await page.goto('/service/history');
    await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
  });
});
