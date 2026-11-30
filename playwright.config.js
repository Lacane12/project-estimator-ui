import { defineConfig } from '@playwright/test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'npm run preview -- --port 4173 --strictPort',
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
    },
    {
      command: `node "${process.env.BACKEND_ENTRY || '../project-estimator/src/server.js'}"`,
      url: 'http://127.0.0.1:3007/health',
      reuseExistingServer: false,
      env: {
        PORT: '3007',
        DATA_FILE: join(tmpdir(), `estimator-ui-e2e-${process.pid}.json`),
        CORS_ORIGINS: 'http://127.0.0.1:4173',
      },
    },
  ],
});
