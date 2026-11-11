/**
 * Smoke tests — verify every public page loads without a JS crash,
 * shows the expected headline / key text, and returns no console errors.
 *
 * These run without authentication so they exercise the full cold-start
 * code path (lazy chunk loading, API calls for /status and /announcements).
 */
import { expect, test } from '@playwright/test';

const publicPages: { path: string; contains: string | RegExp }[] = [
  { path: '/', contains: /upcat|practice|exam|prepare/i },
  { path: '/login', contains: /sign in|log in/i },
  { path: '/register', contains: /create.*account|sign up|register/i },
  { path: '/forgot-password', contains: /forgot|reset.*password/i },
  { path: '/terms', contains: /terms/i },
  { path: '/privacy', contains: /privacy/i },
  { path: '/contact', contains: /contact/i },
  { path: '/recover-account', contains: /recover|access/i },
  { path: '/support/guest', contains: /support|help/i },
];

for (const { path, contains } of publicPages) {
  test(`public: ${path} loads without crash`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');

    // Must contain expected keyword (auto-waits for the SPA to render)
    await expect(page.locator('body')).toContainText(contains, { timeout: 15_000 });

    // Page must have rendered meaningful content (not blank)
    await expect
      .poll(async () => (await page.textContent('body'))?.length ?? 0, { timeout: 15_000 })
      .toBeGreaterThan(50);

    // No unhandled React / JS errors
    const critical = errors.filter((e) => !e.includes('favicon') && !e.includes('ERR_ABORTED') && !e.includes('net::') && !e.includes('Failed to load resource'));
    expect(critical, `Console errors on ${path}: ${critical.join(' | ')}`).toHaveLength(0);
  });
}

test('public: /verify-email renders without crash', async ({ page }) => {
  await page.goto('/verify-email?token=invalid-token');
  await page.waitForLoadState('domcontentloaded');
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(20);
});

test('public: /reset-password renders without crash', async ({ page }) => {
  await page.goto('/reset-password?token=invalid-token');
  await page.waitForLoadState('domcontentloaded');
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(20);
});

test('public: unknown route shows 404 page', async ({ page }) => {
  await page.goto('/this-page-does-not-exist-xyz');
  await expect(page.getByRole('heading', { name: /page not found/i })).toBeVisible();
  await expect(page.locator('main')).toContainText(/404/i);
  await expect(page.locator('main')).toContainText(/doesn't exist|was moved/i);
});

test('public: protected /dashboard redirects to /login when unauthenticated', async ({ page }) => {
  await page.goto('/dashboard');
  await page.waitForURL(/login/, { timeout: 10_000 });
  expect(page.url()).toContain('/login');
});

test('public: protected /stats redirects to /login when unauthenticated', async ({ page }) => {
  await page.goto('/stats');
  await page.waitForURL(/login/, { timeout: 10_000 });
  expect(page.url()).toContain('/login');
});
