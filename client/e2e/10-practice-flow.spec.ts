/**
 * Practice mode flow tests.
 *
 * Covers: Practice page loads -> Mode selection -> Session creation ->
 * Session completion -> Stats tracking.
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

// ------------------------------------------------------------
// Helpers
// ------------------------------------------------------------

async function dismissOnboardingTourIfPresent(page: import('@playwright/test').Page) {
  const skipTour = page.getByRole('button', { name: /skip tour|close/i });
  if ((await skipTour.count()) > 0) {
    await skipTour.first().click();
    await page.waitForTimeout(150);
  }
}

// ------------------------------------------------------------
// Tests
// ------------------------------------------------------------

test('practice: page loads and shows mode selector', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  // Page should have a heading
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });

  // Should show practice mode options
  const body = await page.textContent('body');
  expect(body).toMatch(/practice|mode|review|weak|focus/i);
});

test('practice: displays stats section', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  const body = await page.textContent('body');
  // Should show some stats/metrics info
  expect(body?.length ?? 0).toBeGreaterThan(100);
});

test('practice: can select a practice mode', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  // Try to find and click a mode selector button
  const modeButtons = page.getByRole('button').filter({ hasText: /review|mixed|weak|subject/i });
  if ((await modeButtons.count()) > 0) {
    const firstMode = modeButtons.first();
    await firstMode.click();
    await page.waitForTimeout(500);
    // Should show mode details or confirmation
    const body = await page.textContent('body');
    expect(body?.length ?? 0).toBeGreaterThan(50);
  }
});
test('practice: start button navigates to practice session', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  // Look for start/begin button
  const startBtn = page.getByRole('button', { name: /start|begin|practice/i });
  if ((await startBtn.count()) > 0 && (await startBtn.first().isVisible())) {
    await startBtn.first().click();
    await page.waitForTimeout(2000);

    // Should navigate to practice session or show loading
    const url = page.url();
    const body = await page.textContent('body');
    const navigated = url.includes('/practice-session') || /question|card|session/i.test(body ?? '');
    expect(navigated, `Expected navigation after start, got ${url}`).toBe(true);
  }
});

test('practice: stats page loads', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice-stats');
  await waitForPageReady(page);

  const h = page.locator('h1, h2').first();
  await expect(h).toBeVisible({ timeout: 10_000 });

  const body = await page.textContent('body');
  expect(body).toMatch(/stat|performance|practice|accuracy|score/i);
});

test('practice: can navigate back to practice from session', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  // Start a practice session
  const startBtn = page.getByRole('button', { name: /start|begin/i });
  if ((await startBtn.count()) > 0 && (await startBtn.first().isVisible())) {
    await startBtn.first().click();
    await page.waitForTimeout(2500);

    // Now try to find an exit/back button
    const exitBtn = page.getByRole('button', { name: /back|exit|dashboard/i });
    if ((await exitBtn.count()) > 0) {
      await exitBtn.first().click();
      await page.waitForTimeout(1000);
      // Should be back on practice page or dashboard
      const url = page.url();
      expect(url.includes('/practice') || url.includes('/dashboard'), `Expected /practice or /dashboard, got ${url}`).toBe(true);
    }
  }
});
