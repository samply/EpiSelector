const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  outputDir: './e2e/screenshots',
  preserveOutput: 'always',
  reporter: [['list'], ['html', { outputFolder: './e2e/report', open: 'never' }]],
  globalTeardown: './e2e/contact-sheet.teardown.cjs',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://127.0.0.1:3000',
    browserName: 'chromium',
    channel: process.env.E2E_BROWSER_CHANNEL || 'chrome',
    headless: true,
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    timezoneId: 'Europe/Berlin',
    acceptDownloads: true,
    // GPU and partial raster anti-alias rounded corners and icons differently from run to run.
    launchOptions: { args: ['--disable-gpu', '--disable-partial-raster'] },
    // Do not record auth requests or tokens in browser traces.
    trace: 'off',
  },
});
