import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: 4, timeout: 30_000, reporter: 'list',
  use: { baseURL: 'http://localhost:5190', channel: 'chrome', trace: 'off' },
  webServer: { command: 'node dev/start.ts --built', url: 'http://localhost:5190/api/courses', env: { PORT: '5190' }, reuseExistingServer: false },
});
