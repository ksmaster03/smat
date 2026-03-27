import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    // Run all test files in a single process, serially — required for shared DB state
    singleFork: true,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/smat_db',
      JWT_SECRET: 'smat-dev-secret-min-32-chars-here!!',
      JWT_REFRESH_SECRET: 'smat-refresh-secret-min-32-chars!!',
      CLIENT_URL: 'http://localhost:5173',
      SF_WEBHOOK_SECRET: 'dev-secret',
      BILLONE_WEBHOOK_SECRET: 'dev-secret',
    },
  },
});
