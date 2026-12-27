import { defineConfig } from '@playwright/test';

// GitHub's machines have no graphics card, so the 3D scenes are drawn slowly there
const ci = !!process.env.CI;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: ci ? 2 : 4,
  timeout: ci ? 90_000 : 30_000,
  expect: { timeout: ci ? 20_000 : 5_000 },
  reporter: 'list',
  use: { baseURL: 'http://localhost:5190', channel: 'chrome', trace: 'off', screenshot: 'only-on-failure' },
  webServer: {
    command: 'node dev/start.ts --built',
    url: 'http://localhost:5190/api/courses',
    env: { PORT: '5190' },
    reuseExistingServer: false,
  },
});
