import { chromium, FullConfig } from '@playwright/test';
import { USERS, type Role } from './helpers.js';
import path from 'path';
import fs from 'fs';

const roles: Role[] = ['admin', 'cs_officer', 'inspector', 'service_center', 'payment'];

async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0].use.baseURL ?? 'http://localhost:5200';
  const stateDir = path.join('e2e', '.auth');
  fs.mkdirSync(stateDir, { recursive: true });

  const browser = await chromium.launch();

  for (const role of roles) {
    const context = await browser.newContext();
    const page = await context.newPage();

    await page.goto(`${baseURL}/login`);
    await page.locator('input[type="email"]').fill(USERS[role].email);
    await page.locator('input[type="password"]').fill(USERS[role].password);
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15_000 });

    await context.storageState({ path: path.join(stateDir, `${role}.json`) });
    await context.close();
  }

  await browser.close();
}

export default globalSetup;
