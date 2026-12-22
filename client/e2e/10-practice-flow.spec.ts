/**
 * Practice mode flow tests.
 *
 * Covers: Practice page loads -> Mode selection -> Session creation ->
 * Session completion -> Stats tracking.
 */
import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { resetFeatureUsage } from './helpers/db';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { isApiAvailable } from './helpers/api';
import { assertPageHealthy, collectPageIssues } from './helpers/traverse';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  // Dedicated dummy reviewer account (never deleted); reset usage quotas.
  user = await getSharedTestUser();
  await resetFeatureUsage(user.email);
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

/**
 * Fresh users have an empty practice deck, which correctly disables Start —
 * and the default Review mode stays disabled until cards are actually due.
 * The app's own answer is the "Add random cards" flow plus a total-deck-gated
 * mode (Mixed): use both so start tests exercise the real user journey.
 */
async function ensureDeck(page: import('@playwright/test').Page) {
  const startBtn = page.getByRole('button', { name: /^start practice$/i });
  await expect(startBtn).toBeVisible({ timeout: 15_000 });
  if (await startBtn.isEnabled()) return;
  // Mixed gates on total deck size, not due cards — usable for fresh decks.
  // (Accessible name includes the mode description, so match loosely.)
  const mixed = page.getByRole('button', { name: /mixed/i });
  if ((await mixed.count()) > 0) {
    await mixed.first().click();
    await page.waitForTimeout(500);
    if (await startBtn.isEnabled()) return;
  }
  const addCards = page.getByRole('button', { name: /add random cards/i });
  await expect(addCards).toBeVisible({ timeout: 10_000 });
  await addCards.click();
  await expect(startBtn).toBeEnabled({ timeout: 30_000 });
}

/** Click Start, dismissing the video interstitial when it appears. */
async function startSession(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^start practice$/i }).click();
  const modal = page.getByTestId('video-ad-modal');
  try {
    await modal.waitFor({ state: 'visible', timeout: 5_000 });
    const skip = page.getByTestId('video-ad-skip');
    await skip.click({ timeout: 30_000 });
  } catch {
    // No interstitial — start proceeds directly.
  }
  await expect(page).toHaveURL(/\/practice\//, { timeout: 20_000 });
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

  await ensureDeck(page);
  await startSession(page);
  await waitForPageReady(page);
  await expect(page.locator('body')).toContainText(/question|choice|answer|practice|session|card/i, { timeout: 15_000 });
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

test('practice: canonical stats page loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/practice/stats');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/practice\/stats/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /stat|performance|practice|accuracy|score/i });
});

test('practice: configure page lists all five practice modes', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/practice-test/configure');
  await waitForPageReady(page);
  await dismissOnboardingTourIfPresent(page);
  await expect(page).toHaveURL(/\/upcat\/practice-test\/configure/);
  // Wait for the actual practice UI (lazy chunk + stats load), not just chrome.
  await expect(page.getByRole('heading', { name: /choose a mode/i })).toBeVisible({ timeout: 30_000 });
  // All five modes (review, weak_areas, subject_focus, mixed, random) must be selectable.
  const body = (await page.textContent('body')) ?? '';
  for (const mode of [/review/i, /weak/i, /subject|focus/i, /mixed/i, /random/i]) {
    expect(body, `mode ${mode} missing on configure page`).toMatch(mode);
  }
  await assertPageHealthy(page, finishCollect);
});

test('practice: real session renders question content cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/practice');
  await waitForPageReady(page);
  await dismissOnboardingTourIfPresent(page);
  await ensureDeck(page);
  await startSession(page);
  await waitForPageReady(page);
  // A question (or empty-bank notice) must render — proves the session player works.
  await expect(page.locator('body')).toContainText(/question|choice|answer|practice|session|empty|no questions/i, {
    timeout: 15_000,
  });
  await assertPageHealthy(page, finishCollect);
});

test('practice: can navigate back to practice from session', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/practice');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  // Start a practice session
  await ensureDeck(page);
  await startSession(page);
  await waitForPageReady(page);

  // Now try to find an exit/back button
  const exitBtn = page.getByRole('button', { name: /back|exit|dashboard/i });
  if ((await exitBtn.count()) > 0) {
    await exitBtn.first().click();
    await page.waitForTimeout(1000);
    // Should be back on practice page or dashboard
    const url = page.url();
    expect(url.includes('/practice') || url.includes('/dashboard'), `Expected /practice or /dashboard, got ${url}`).toBe(true);
  }
});
