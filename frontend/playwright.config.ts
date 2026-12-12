import { defineConfig, devices } from '@playwright/test';

const API_URL = process.env.E2E_API_URL ?? 'http://localhost:3000';
const WEB_URL = process.env.E2E_WEB_URL ?? 'http://localhost:5173';

/**
 * Full-stack journeys: real browser → Vite app → Nest API → PostgreSQL.
 * Starts both servers unless they are already running. Needs a migrated, seeded database
 * (`npm run seed` in backend/) so the seeded admin can create the events under test.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  // A deployed site (E2E_WEB_URL) answers over the internet, often from a sleeping free
  // instance; locally 5 s is plenty.
  expect: { timeout: process.env.E2E_WEB_URL ? 20_000 : 5_000 },
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run build --prefix ../backend && npm run start:prod --prefix ../backend',
      url: `${API_URL}/health`,
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: 'npm run dev',
      url: WEB_URL,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
