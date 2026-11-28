import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', fullyParallel: false, workers: 1,
  reporter: [['list'], ['json', {outputFile:'test-results/report.json'}]],
  use: {baseURL: 'http://127.0.0.1:4179', channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true, screenshot: 'only-on-failure'},
  webServer: {command: 'npm run preview -- --host 127.0.0.1 --port 4179 --strictPort', url: 'http://127.0.0.1:4179', reuseExistingServer: !process.env.CI},
});
