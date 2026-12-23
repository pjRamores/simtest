/**
 * Authenticated reviewee page tests.
 * One shared test user is created, all tests run with an injected JWT,
 * then the user is cleaned up at the end.
 *
 * Covers: Dashboard, Stats, Settings, Support list.
 */
import { expect, test } from '@playwright/test';
import { createTestUser, teardownTestUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { isApiAvailable } from './helpers/api';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  user = await createTestUser();
});

test.afterAll(async () => {
  await teardownTestUser(user.email);
});

// --------------------------------------------------
// Dashboard
// --------------------------------------------------

test('dashboard: loads and shows welcome / start exam button', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Heading with user's name or "Dashboard"
  const h = page.locator('h1, h2').first();
  await expect(h).toBeVisible({ timeout: 10_000 });

  // Dashboard now exposes a "Mock Exam" start card button.
  const startBtn = page.getByRole('button', { name: /mock exam|start|begin|new.*exam/i });
  await expect(startBtn).toBeVisible({ timeout: 10_000 });
});

test('dashboard: shows recent sessions section', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);
  // "Recent" or "Previous" or "History" section (auto-waits through redirects)
  await expect(page.locator('body')).toContainText(/recent|previous|history|session/i, { timeout: 15_000 });
});

test('dashboard: start exam button is clickable and navigates', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);
  const startBtn = page.getByRole('button', { name: /mock exam|start|begin|new.*exam/i });
  await expect(startBtn).toBeEnabled({ timeout: 10_000 });
  await startBtn.click();
  // After clicking, either navigate to /exam/:id or show a modal confirmation
  await page.waitForTimeout(2000);
  const url = page.url();
  const body = await page.textContent('body');
  const navigated = url.includes('/exam/') || /question|exam|timer/i.test(body ?? '');
  expect(navigated, `Expected /exam/ navigation but got ${url}`).toBe(true);
});

// --------------------------------------------------
// Stats
// --------------------------------------------------

test('stats: page loads with chart/stats sections', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/stats');
  await waitForPageReady(page);

  const h = page.locator('h1, h2').first();
  await expect(h).toBeVisible({ timeout: 10_000 });
  const body = await page.textContent('body');
  expect(body).toMatch(/stat|performance|overview|accuracy|score/i);
});

// --------------------------------------------------
// Settings
// --------------------------------------------------

test('settings: page loads and shows user info', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/settings');
  await waitForPageReady(page);

  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  const body = await page.textContent('body');
  // Should show the user's email
  expect(body).toContain(user.email);
});
test('settings: change password section is visible', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/settings');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/settings$/);
  await expect(
    page
      .locator('h1, h2, h3')
      .filter({ hasText: /change password|set a password|linked accounts/i })
      .first(),
  ).toBeVisible({ timeout: 10_000 });
});

// ----------------------------------------
// Support (tickets list)
// ----------------------------------------

test('support: tickets page loads for authenticated user', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/support');
  await waitForPageReady(page);

  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  const body = await page.textContent('body');
  expect(body).toMatch(/ticket|support/i);
  // "New ticket" button
  const newBtn = page.getByRole('button', { name: /new.*ticket|open.*ticket/i });
  await expect(newBtn).toBeVisible({ timeout: 8_000 });
});
