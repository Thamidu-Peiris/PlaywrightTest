// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,         // all tests run in parallel
  retries: process.env.CI ? 2 : 0,  // retry failures in CI
  workers: process.env.CI ? 4 : undefined,

  reporter: [
    ['html'],          // visual HTML report
    ['github'],        // annotations in GitHub PR
    ['list'],          // console output
  ],

  use: {
    baseURL: 'https://myapp.com',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  // Test on multiple browsers
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox',  use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit',   use: { ...devices['Desktop Safari'] } },
    { name: 'Mobile Chrome', use: { ...devices['Pixel 7'] } },
  ],
});
