import { defineConfig } from '@playwright/test';

type LocalVideoMode = 'off' | 'on' | 'retain-on-failure' | 'on-first-retry';

// App-V Chrome (system-wide install) allows remote debugging unlike the
// enterprise-managed Edge build on this machine. We point executablePath
// directly at it and omit any channel so Playwright never probes a different
// registry-based path.

const APPV_CHROME =
  'C:\ProgramData\Microsoft\AppV\Client\Integration\081C567C-CE6B-4C98-B3AB-DAAF133F6153\Root\VFS\ProgramFilesX64\Google\Chrome\Application\chrome.exe';

const executablePath = process.env.PLAYWRIGHT_Browser_PATH ?? APPV_CHROME;
const headless = process.env.PLAYWRIGHT_HEADLESS ? process.env.PLAYWRIGHT_HEADLESS !== '0' : true;
const requestedVideo = process.env.PLAYWRIGHT_VIDEO;
const video: LocalVideoMode =
  requestedVideo === 'on' || requestedVideo === 'retain-on-failure' || requestedVideo === 'on-first-retry' || requestedVideo === 'off'
    ? requestedVideo
    : process.env.CI
    ? 'retain-on-failure'
    : 'off';

export default defineConfig({
  testDir: './e2e',
  outputDir: './playwright-results',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  timeout: 60_000,

  reporter:[[['list'], ['html'], { outputFolder: 'playwright-report', open: 'never' }]],

  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:5173',
    browserName: 'chromium',
    headless,
    launchOptions: {
      executablePath,
      args: ['--start-maximized'],
    },
    viewport: { width: 1280, height: 800 },
    screenshot: 'only-on-failure',
    video,
    trace: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 20_000,
  },

  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        // launchOptions: {
        //   executablePath,
        // },
      },
    },
  ],
});
