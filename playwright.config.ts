import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  timeout: 22000,
  expect: { timeout: 5000 },
  use: {
    baseURL: 'http://127.0.0.1:4601',
    channel: 'chrome',
    viewport: { width: 1366, height: 880 },
    reducedMotion: 'reduce',
  },
  webServer: {
    reuseExistingServer: true,
    command: 'npm run preview -- --host 127.0.0.1 --port 4601 --ignore-lock',
    url: 'http://127.0.0.1:4601',
  },
})
