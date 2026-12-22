import { Page } from '@playwright/test';

/**
 * Log in through the UI login form. After success the app navigates to /dashboard.
 * Retries the submit once: a transient 429 (shared rate-limit buckets) or a
 * slow API can swallow the first attempt with an error toast.
 */
export async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByPlaceholder('juan@example.com').fill(email);
  await page.locator('input[type="password"]').fill(password);
  let loginStatus: string = 'no-request';
  const onResponse = (res: { url: () => string; status: () => number }) => {
    if (res.url().includes('/api/auth/login')) loginStatus = `HTTP ${res.status()}`;
  };
  const onFailed = (req: { url: () => string; failure?: () => { errorText: string } | null }) => {
    if (req.url().includes('/api/auth/login')) loginStatus = `request-failed: ${req.failure?.()?.errorText ?? '?'}`;
  };
  page.on('response', onResponse);
  page.on('requestfailed', onFailed);
  try {
    const signIn = page.getByRole('button', { name: /sign in|log in/i });
    await signIn.click();
    const attempt = async (timeout: number) => page.waitForURL('**/dashboard', { timeout });
    try {
      await attempt(12_000);
      return;
    } catch {
      // Retry when the failure is plausibly transient: an observed HTTP 429 /
      // failed request (toast may already have dismissed), or visible error text.
      const body = (await page.textContent('body')) ?? '';
      const transient =
        /too many|rate|try again|network|error|invalid|incorrect/i.test(body) || !/^HTTP 2/.test(loginStatus);
      if (!transient) {
        throw new Error(
          `Login did not navigate (no error shown) [login ${loginStatus}]: ${page.url()} :: ${body.slice(0, 200)}`,
        );
      }
      await signIn.click();
      try {
        await attempt(20_000);
      } catch {
        const retryBody = (await page.textContent('body')) ?? '';
        throw new Error(
          `Login failed after retry [login ${loginStatus}]: ${page.url()} :: ${retryBody.slice(0, 200)}`,
        );
      }
    }
  } finally {
    page.off('response', onResponse);
    page.off('requestfailed', onFailed);
  }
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
