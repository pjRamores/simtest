/**
 * Authenticated reviewee page tests.
 * One shared test user is created, all tests run with an injected JWT,
 * then the user is cleaned up at the end.
 *
 * Covers: Dashboard, Stats, Settings, Support list.
 */
import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { apiGet, apiPost, isApiAvailable } from './helpers/api';
import { assertPageHealthy, collectPageIssues } from './helpers/traverse';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  user = await getSharedTestUser();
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

// ----------------------------------------
// Profile (canonical exam-scoped page)
// ----------------------------------------

test('profile: exam-scoped profile loads with user info, no errors', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/profile');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/profile/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /level|achievement|trophy|streak|profile/i });
});

// ----------------------------------------
// Settings payments
// ----------------------------------------

test('settings/payments: page loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/settings/payments');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/settings\/payments/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /payment|billing|subscription|plan/i });
});

// ----------------------------------------
// Support ticket detail
// ----------------------------------------

test('support: ticket detail renders (creating a ticket when none exist)', async ({ page }) => {
  await injectAuthToken(page, user.token);
  let ticketNumber: string | undefined;
  const listed = await apiGet('/support/tickets', user.token);
  const tickets = (listed.body as { data?: { items?: { ticketNumber?: string }[] } })?.data?.items ?? [];
  ticketNumber = tickets.find((t) => t.ticketNumber)?.ticketNumber;
  if (!ticketNumber) {
    const created = await apiPost(
      '/support/tickets',
      { type: 'general_support', subject: 'E2E traversal ticket', description: 'Created by reviewer traversal spec.', priority: 'low' },
      user.token,
    );
    ticketNumber =
      (created.body as { data?: { ticketNumber?: string; ticket?: { ticketNumber?: string } } })?.data?.ticketNumber ??
      (created.body as { data?: { ticket?: { ticketNumber?: string } } })?.data?.ticket?.ticketNumber;
  }
  expect(ticketNumber, 'expected a ticket number from list or create').toBeTruthy();

  const finishCollect = collectPageIssues(page);
  await page.goto(`/support/${ticketNumber}`);
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /ticket|support|message|e2e traversal/i });
});

// ----------------------------------------
// Pricing + payment-status pages (reviewer context)
// ----------------------------------------

test('pricing: loads for authenticated reviewer', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/pricing');
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /pricing|plan|premium|free/i });
});

for (const status of ['success', 'processing', 'failed', 'cancelled'] as const) {
  test(`payment/${status}: status page renders cleanly`, async ({ page }) => {
    await injectAuthToken(page, user.token);
    const finishCollect = collectPageIssues(page);
    await page.goto(`/payment/${status}`);
    await waitForPageReady(page);
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
    await assertPageHealthy(page, finishCollect);
  });
}

test('payment/:planId: plan button links to a healthy checkout page', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/pricing');
  await waitForPageReady(page);
  const planBtn = page.getByRole('button', { name: /choose|select|subscribe|get started|upgrade/i }).first();
  await expect(planBtn).toBeVisible({ timeout: 10_000 });
  await planBtn.click();
  await expect(page).toHaveURL(/\/payment\//, { timeout: 15_000 });
  await waitForPageReady(page);
  await assertPageHealthy(page, finishCollect, { expectText: /payment|pay|qr|scan|plan/i });
});

// ----------------------------------------
// Exam landing + mock-exam analytics
// ----------------------------------------

test('exam landing: /upcat renders for reviewer', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat');
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect);
});

test('mock-exam: analytics page loads (not a start flow)', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/mock-exam');
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /analy|study.?plan|performance|overview/i });
});
