// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Playwright Configuration for KampusNote E2E Tests
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  // Directory containing test files
  testDir: './tests',

  // Maximum time a single test can run (30 seconds)
  timeout: 30_000,

  // Maximum time for expect() assertions (5 seconds)
  expect: {
    timeout: 5_000,
  },

  // Run tests in parallel across files
  fullyParallel: true,

  // Fail the build on CI if test.only is left in source
  forbidOnly: !!process.env.CI,

  // Retry failed tests once on CI, no retries locally
  retries: process.env.CI ? 2 : 0,

  // Limit parallel workers on CI to avoid flakiness
  workers: process.env.CI ? 1 : undefined,

  // Reporter configuration
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
  ],

  // Shared settings for all projects
  use: {
    // Base URL for all page.goto() calls
    baseURL: 'https://kampusnote-api.budasuyasa.workers.dev',

    // Capture screenshot on failure
    screenshot: 'only-on-failure',

    // Record trace on first retry for debugging
    trace: 'on-first-retry',

    // Record video on failure
    video: 'retain-on-failure',

    // Default navigation timeout (15 seconds)
    navigationTimeout: 15_000,

    // Default action timeout (10 seconds)
    actionTimeout: 10_000,
  },

  // Browser projects to test against
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // Uncomment to test on additional browsers:
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
