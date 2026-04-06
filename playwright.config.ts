import { defineConfig, devices } from '@playwright/test';
import path from 'path';

const authDir = path.join('e2e', '.auth');

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['html', { open: 'never' }], ['list']],
  globalSetup: './e2e/global.setup.ts',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5200',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'th-TH',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Default to no auth; individual tests override via storageState
      },
    },
  ],
  // No webServer block — run `npm run dev` separately before running E2E
});
