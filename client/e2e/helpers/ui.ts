import { Page } from '@playwright/test';

/**
 * Log in through the UI login form. After success the app navigates to /dashboard.
 */
export async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByPlaceholder('juan@example.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole('button', { name: /sign in|log in/i }).click();
  await page.waitForURL('**/dashboard');
}

/**
 * Inject a JWT directly into localStorage so tests can skip the login UI
 * and jump straight to a protected page.
 * The store reads `localStorage.getItem("token")` on init.
 */
export async function injectAuthToken(page: Page, token: string) {
  await page.addInitScript((t) => {
    localStorage.setItem('token', t);
  }, token);
}

/**
 * Wait for no loading spinners to be visible (lazy-loaded chunks).
 */
export async function waitForPageReady(page: Page) {
  await page.waitForLoadState('domcontentloaded');
  // Spinner: look for a role=status or a common spinner selector if present
  try {
    await page.waitForFunction(() => !document.querySelector('[role="status"]'), { timeout: 5000 });
  } catch {
    // fine — no spinner present
  }
}
