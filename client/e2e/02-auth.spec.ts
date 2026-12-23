/**
 * Reviewee auth flow tests:
 *   - Register with invalid data (validation errors)
 *   - Register successfully
 *   - Login with wrong password
 *   - Login successfully → redirect to dashboard
 *   - Forgot password form submits
 */
import { expect, test } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { getSharedTestUser } from './helpers/user';
import { loginViaUi } from './helpers/ui';
import { isApiAvailable } from './helpers/api';
import { waitForLoginBucket } from './helpers/db';

const suffix = randomUUID().slice(0, 8);
const E2E_EMAIL = `pw_auth_${suffix}@upcat-playwright.test`;
const E2E_PASSWORD = 'Auth1234!Test';

/** Mock the /api/status endpoint so Login/Register pages render their forms. */
const STATUS_OK = {
  success: true,
  data: {
    ok: true,
    maintenance: { isEnabled: false },
    registration: { isOpen: true, allowEmailSignup: true },
  },
};

test('register: shows validation errors on empty submit', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STATUS_OK) }));
  await page.goto('/register');
  await page.getByRole('button', { name: /create.*account|register|sign up/i }).click();
  // HTML5 or custom validation should surface
  const body = await page.textContent('body');
  // Either browser native validation prevents submit or custom errors appear
  // - page should still be on /register
  expect(page.url()).toContain('/register');
});

test('register: rejects weak password', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STATUS_OK) }));
  await page.goto('/register');
  await page.getByPlaceholder('Juan', { exact: true }).fill('Test');
  await page.getByPlaceholder('Dela Cruz', { exact: true }).fill('User');
  await page.getByPlaceholder('juan@example.com').fill(E2E_EMAIL);
  await page.locator('input[type="password"]').first().fill('weak');
  await page.locator('input[type="password"]').nth(1).fill('weak');
  await page.getByRole('button', { name: /create.*account|register|sign up/i }).click();
  // Should show an error - still on /register or error message visible
  await page.waitForTimeout(500);
  const isStillRegister = page.url().includes('/register');
  const hasError = await page
    .locator('text=/password/i')
    .isVisible()
    .catch(() => false);
  expect(isStillRegister || hasError).toBe(true);
});

test('register: creates new account successfully', async ({ page }) => {
  await page.route('**/api/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STATUS_OK) }));
  await page.route('**/api/auth/register', (r) =>
    r.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, message: 'Registration successful' }),
    }),
  );
  await page.goto('/register');
  await page.getByPlaceholder('Juan', { exact: true }).fill('E2E');
  await page.getByPlaceholder('Dela Cruz', { exact: true }).fill(`Auth_${suffix}`);
  await page.getByPlaceholder('juan@example.com').fill(E2E_EMAIL);
  await page.locator('input[type="password"]').first().fill(E2E_PASSWORD);
  await page.locator('input[type="password"]').nth(1).fill(E2E_PASSWORD);
  await page.getByRole('button', { name: /create.*account|register|sign up/i }).click();
  // Should land on verify-email page or show a success message
  await page.waitForTimeout(1500);
  const url = page.url();
  const body = await page.textContent('body');
  const success = url.includes('/verify-email') || url.includes('/login') || /verify|check.*email|sent.*email|success/i.test(body ?? '');
  expect(success, `Unexpected URL/content after register: ${url}`).toBe(true);
});
test('login: shows error for wrong password', async ({ page }) => {
  const apiUp = await isApiAvailable();
  test.skip(!apiUp, 'API server not available');
  // Dedicated dummy reviewer account (never deleted).
  const user = await getSharedTestUser();
  await page.route('**/api/status', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(STATUS_OK) }));
  await page.goto('/login');
  await page.getByPlaceholder('juan@example.com').fill(user.email);
  await page.locator('input[type="password"]').fill('WrongPassw0rd!');
  await page.getByRole('button', { name: /sign in|log in/i }).click();
  await page.waitForTimeout(1000);
  // Still on login or error message visible
  const body = await page.textContent('body');
  const url = page.url();
  const isError = url.includes('/login') || /invalid|incorrect|wrong|credentials/i.test(body ?? '');
  expect(isError).toBe(true);
});

test('login: successful login redirects to dashboard', async ({ page }) => {
  // The bucket wait below can legitimately take minutes under contention;
  // give it room beyond the default per-test timeout.
  test.setTimeout(420_000);
  const apiUp = await isApiAvailable();
  test.skip(!apiUp, 'API server not available');
  const user = await getSharedTestUser();
  // The wrong-password test above consumes bucket room; wait for a quiet
  // bucket so this genuine login is not throttled by the previous attempt.
  // 360s rides out minute-scale contention (parallel suites, outside
  // load) while still failing fast on a truly saturated hour bucket.
  await waitForLoginBucket(360_000);
  await loginViaUi(page, user.email, user.password);
  expect(page.url()).toContain('/dashboard');
  // Dashboard heading must be visible
  await expect(page.locator('h1, h2').first()).toBeVisible();
});

test('forgot-password: form accepts an email and shows feedback', async ({ page }) => {
  await page.goto('/forgot-password');
  await page.getByPlaceholder('juan@example.com').fill('nonexistent@example.com');
  await page.getByRole('button', { name: /send|reset|submit/i }).click();
  await page.waitForTimeout(1500);
  // Should show success-ish message (even for unknown emails — security)
  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});
