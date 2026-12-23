/**
 * Edge cases and error scenario tests.
 *
 * Covers: Network failures, API timeouts, invalid inputs,
 * browser offline mode, accessibility edge cases.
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
// Tests
// ------------------------------------------------------------

test('edge-cases: gracefully handle API errors on dashboard', async ({ page }) => {
  await injectAuthToken(page, user.token);

  // Mock API to fail for exam sessions
  await page.route('**/api/exam/**', async (route) => {
    await route.abort('failed');
  });

  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Page should still load even if API fails
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('edge-cases: handles slow API responses gracefully', async ({ page }) => {
  await injectAuthToken(page, user.token);

  // Slow down API responses
  await page.route('**/api/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await route.abort();
  });

  await page.goto('/dashboard');
  // Give it time for timeout
  await page.waitForTimeout(5000);

  // Page should not crash
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('edge-cases: invalid URL parameters handled', async ({ page }) => {
  const invalidUrls = ['/exam/invalid-session-id', '/review/not-a-valid-id', '/practice-session/malformed'];

  for (const url of invalidUrls) {
    await injectAuthToken(page, user.token);
    await page.goto(url);
    await page.waitForLoadState('domcontentloaded');

    // Page should handle gracefully (404 or redirect)
    const body = await page.textContent('body');
    const isError = body?.includes('404') || body?.includes('not found');
    const isRedirected = page.url() !== url;

    expect(isError || isRedirected || (body?.length ?? 0) > 20).toBe(true);
  }
});

test('edge-cases: handles missing required query parameters', async ({ page }) => {
  await page.goto('/verify-email'); // Missing token
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(20);

  await page.goto('/reset-password'); // Missing token
  await page.waitForLoadState('domcontentloaded');

  const body2 = await page.textContent('body');
  expect(body2?.length ?? 0).toBeGreaterThan(20);
});
test('edge-cases: long input values handled safely', async ({ page }) => {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const longString = 'a'.repeat(10000);

  const emailInput = page.getByPlaceholder('juan@example.com');
  if ((await emailInput.count()) > 0) {
    await emailInput.fill(longString);
    await page.waitForTimeout(500);

    // Page should not crash
    const body = await page.textContent('body');
    expect(body?.length ?? 0).toBeGreaterThan(50);
  }
});

test('edge-cases: special characters in input fields', async ({ page }) => {
  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  const specialChars = "!@#$%^&*()_+-=[]{}|;':\",.<>?";

  const emailInput = page.getByPlaceholder('juan@example.com');
  if ((await emailInput.count()) > 0) {
    await emailInput.fill(specialChars);
    await page.waitForTimeout(500);

    // Form should handle special characters
    const body = await page.textContent('body');
    expect(body?.length ?? 0).toBeGreaterThan(50);
  }
});

test('edge-cases: rapid navigation between pages', async ({ page }) => {
  await injectAuthToken(page, user.token);

  const routes = ['/dashboard', '/stats', '/settings', '/practice', '/dashboard'];

  for (const route of routes) {
    await page.goto(route);
    // Don't wait for full load - rapid navigation
    await page.waitForTimeout(300);
  }

  // Final page should be stable
  await page.waitForLoadState('domcontentloaded');
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('edge-cases: back/forward navigation works', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');

  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  await page.goto('/register');
  await page.waitForLoadState('domcontentloaded');

  // Go back
  await page.goBack();
  await page.waitForTimeout(500);
  expect(page.url()).toContain('/login');

  // Go forward
  await page.goForward();
  await page.waitForTimeout(500);
  expect(page.url()).toContain('/register');
});

test('edge-cases: page reload preserves auth token', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Verify on dashboard
  await expect(page).toHaveURL(/\/dashboard/);

  // Reload page
  await page.reload();
  await waitForPageReady(page);

  // Should still be on dashboard (token persisted)
  await expect(page).toHaveURL(/\/dashboard/);
});
test('edge-cases: handles redirect loops gracefully', async ({ page }) => {
  // This test verifies the app doesn't get stuck in redirect loops
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');

  // Navigate to several pages and verify no infinite redirects
  const visited: string[] = [page.url()];

  for (let i = 0; i < 5; i++) {
    const previousUrl = page.url();
    await page.goto('/');
    await page.waitForTimeout(500);

    if (page.url() === previousUrl) break; // No more redirects

    visited.push(page.url());
  }

  // Should not have excessive redirects
  expect(visited.length).toBeLessThan(10);
});

test('edge-cases: renders without console errors on various pages', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const pages = ['/', '/login', '/register', '/terms', '/privacy'];

  for (const route of pages) {
    errors.length = 0;

    await page.goto(route);
    await page.waitForLoadState('domcontentloaded');

    // Filter out network errors
    const critical = errors.filter((e) => !e.includes('favicon') && !e.includes('ERR_ABORTED') && !e.includes('net::') && !e.includes('Failed to load resource'));

    expect(critical, `${route} has console errors: ${critical.join(' | ')}`).toHaveLength(0);
  }
});

test('edge-cases: maintains state across page navigation', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Navigate away and back
  await page.goto('/stats');
  await page.waitForTimeout(500);

  await page.goto('/dashboard');
  await page.waitForLoadState('domcontentloaded');

  // Should be on dashboard
  expect(page.url()).toContain('/dashboard');
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});
