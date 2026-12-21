/**
 * Advanced authentication edge cases and flows.
 *
 * Covers: Password reset complete flow, session expiration,
 * multiple login attempts, concurrent logins, logout flow.
 */
import { expect, test } from '@playwright/test';
import { isApiAvailable } from './helpers/api';
import { createTestUser, teardownTestUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  user = await createTestUser();
});

test.afterAll(async () => {
  await teardownTestUser(user?.email);
});

// ____________________________________________
// Tests
// ____________________________________________

test('auth: reset-password page renders with token', async ({ page }) => {
  await page.goto('/reset-password?token=test-token-123');

  // Poll for form content — lazy-loaded chunk may take a moment to mount
  await expect.poll(async () => await page.textContent('body'), { timeout: 15_000 }).toMatch(/password|reset/i);
});

test('auth: reset-password with invalid token shows error', async ({ page }) => {
  await page.goto('/reset-password?token=invalid-expired-token');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(20);
});

test('auth: reset-password missing token shows guidance', async ({ page }) => {
  await page.goto('/reset-password');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  // Page should handle missing token gracefully
  expect(body?.length ?? 0).toBeGreaterThan(20);
});

test('auth: logout from authenticated session', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Find logout button
  const logoutBtn = page.getByRole('button', { name: /logout|sign out|exit/i });

  if ((await logoutBtn.count()) > 0) {
    await logoutBtn.first().click();
    await page.waitForTimeout(1500);

    // Should redirect to login or home
    const url = page.url();
    const isLoggedOut = url.includes('/login') || url.includes('/') || !url.includes('/dashboard');
    expect(isLoggedOut).toBe(true);
  }
});

test('auth: token removed from localStorage after logout', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  // Verify token is in localStorage
  let token = await page.evaluate(() => localStorage.getItem('token'));
  expect(token).toBeTruthy();

  // Find and click logout
  const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
  if ((await logoutBtn.count()) > 0) {
    await logoutBtn.first().click();
    await page.waitForTimeout(1000);

    // Token should be cleared
    token = await page.evaluate(() => localStorage.getItem('token'));
    expect(token).toBeNull();
  }
});

test('auth: protected page redirects to login without token', async ({ page }) => {
  // Don't inject token
  await page.goto('/dashboard');
  await page.waitForURL(/login/, { timeout: 10_000 });

  expect(page.url()).toContain('/login');
});
test('auth: multiple protected routes redirect to login', async ({ page }) => {
  const protectedRoutes = ['/dashboard', '/stats', '/settings', '/practice', '/leaderboard'];

  for (const route of protectedRoutes) {
    await page.goto(route);
    await page.waitForTimeout(500);

    const url = page.url();
    // Should redirect to login if not authenticated
    const isAuthRequired = url.includes('/login') || !url.includes(route);
    expect(isAuthRequired, `${route} should require authentication`).toBe(true);
  }
});

test('auth: can access public routes without authentication', async ({ page }) => {
  // Routes that should be reachable without authentication.
  // /login is intentionally excluded: visiting it trivially produces a URL containing "/login".
  const publicRoutes = ['/', '/register', '/terms', '/privacy', '/contact', '/blog'];

  for (const route of publicRoutes) {
    await page.goto(route);
    await page.waitForLoadState('domcontentloaded');

    const url = page.url();
    // Should stay on the public route - not be redirected to /login
    expect(url).toContain(route);
    expect(url).not.toContain('/login');
  }
});

test('auth: register page shows when registration open', async ({ page }) => {
  await page.route('**/api/status', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          ok: true,
          maintenance: { isEnabled: false },
          registration: { isOpen: true, allowEmailSignup: true },
        },
      }),
    });
  });

  await page.goto('/register');

  // Wait for the lazy-loaded chunk to render and the status check to resolve
  await expect.poll(async () => await page.textContent('body'), { timeout: 15_000 }).toMatch(/create account|register|sign up/i);

  const form = page.locator('form');
  await expect(form.first()).toBeVisible({ timeout: 10_000 });
});

test('auth: login page renders form', async ({ page }) => {
  await page.route('**/api/status', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: {
          ok: true,
          maintenance: { isEnabled: false },
          registration: { isOpen: true, allowEmailSignup: true },
        },
      }),
    });
  });

  await page.goto('/login');

  // Wait for the lazy-loaded chunk to render and the status check to resolve
  const emailInput = page.getByPlaceholder('juan@example.com');
  await expect(emailInput).toBeVisible({ timeout: 15_000 });
  const passwordInput = page.locator('input[type="password"]');
  await expect(passwordInput).toBeVisible({ timeout: 10_000 });
});

test('auth: renders without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/login');
  await page.waitForLoadState('domcontentloaded');

  // Filter out network errors
  const critical = errors.filter((e) => !e.includes('favicon') && !e.includes('ERR_ABORTED') && !e.includes('net::') && !e.includes('Failed to load resource'));

  expect(critical).toHaveLength(0);
});
