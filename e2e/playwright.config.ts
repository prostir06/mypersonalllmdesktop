import { existsSync } from 'node:fs';
import { chromium, defineConfig } from '@playwright/test';
import { CURRENT_TOUR_VERSION, TOUR_STORAGE_KEY } from '../frontend/src/config/tourVersion';

const channel =
  process.env.E2E_BROWSER_CHANNEL ||
  (!process.env.CI && !existsSync(chromium.executablePath()) ? 'chrome' : undefined);

export default defineConfig({
  testDir: '.',
  timeout: 90_000,
  // Serialize: shared Docker IP hits authLimiter when many workers register/login.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    channel,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    storageState: {
      cookies: [],
      origins: [
        {
          origin: process.env.E2E_BASE_URL || 'http://localhost:3000',
          localStorage: [
            {
              name: TOUR_STORAGE_KEY,
              value: CURRENT_TOUR_VERSION,
            },
          ],
        },
      ],
    },
  },
});
