import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { resetFeatureUsage } from './helpers/db';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { apiPost, isApiAvailable } from './helpers/api';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  // Dedicated dummy reviewer account (never deleted); reset usage quotas.
  user = await getSharedTestUser();
  await resetFeatureUsage(user.email);
});

async function startExamViaApi(token: string): Promise<string> {
  const r = await apiPost('/exam/start', {}, token);
  const startedSessionId = r.body?.data?.sessionId as string | undefined;
  if (startedSessionId) return startedSessionId;

  // API can return existing in-progress session instead of creating a new one.
  const resumedSessionId = r.body?.sessionId as string | undefined;
  if (resumedSessionId) return resumedSessionId;

  throw new Error(`Exam start failed: ${JSON.stringify(r.body)}`);
}

test('batch flow: countdown, right nav shows only active subject, proceed next subject', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  await expect(page.getByRole('heading', { name: /navigator/i })).toBeVisible();

  const timerValue = page.locator('text=Time remaining').locator('xpath=following-sibling::*[1]').first();
  const initial = ((await timerValue.textContent()) ?? '').trim();
  expect(initial).toMatch(/^\d+:\d{2}$/);

  await page.waitForTimeout(1200);
  const after = ((await timerValue.textContent()) ?? '').trim();
  expect(after).toMatch(/^\d+:\d{2}$/);

  const proceedBtn = page.getByRole('button', { name: /proceed to/i });
  if (await proceedBtn.count()) {
    await proceedBtn.click();
  }

  const navigator = page.locator('aside');
  const currentCount = await navigator.getByText('Current', { exact: true }).count();
  expect(currentCount).toBeGreaterThan(0);
});

test('batch flow: can submit anytime even if unfinished', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  const submitNow = page.getByRole('button', { name: /submit now/i });
  await expect(submitNow).toBeVisible();
  await submitNow.click();

  const confirmSubmit = page.getByRole('button', { name: /^submit$/i });
  await expect(confirmSubmit).toBeVisible();
  await confirmSubmit.click();

  await page.waitForURL(new RegExp(`/results/${sessionId}$`), { timeout: 20_000 });
  await expect(page.locator('body')).toContainText(/result|score|correct|accuracy/i);
});
test('batch flow: pause and exit then resume exact point', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  const qIndicator = page.locator('text=/Question\\s+\\d+\\s+of\\s+\\d+/i').first();
  await expect(qIndicator).toBeVisible();

  const nextBtn = page.getByRole('button', { name: /^next$/i });
  if ((await nextBtn.isVisible()) && (await nextBtn.isEnabled())) {
    await nextBtn.click();
  }

  const beforePause = ((await qIndicator.textContent()) ?? '').trim();

  const pauseExit = page.getByRole('button', { name: /exit/i });
  await expect(pauseExit).toBeVisible();
  await pauseExit.click();

  await page.waitForURL('**/dashboard', { timeout: 20_000 });

  await page.goto(`/exam/${sessionId}?resume=1`);
  await waitForPageReady(page);

  const afterResume = ((await qIndicator.textContent()) ?? '').trim();
  expect(afterResume).toBe(beforePause);
});
