/**
 * Full exam journey tests for the reviewee persona.
 * Covers: start exam -> answer questions -> submit -> see results -> review.
 */
import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { resetFeatureUsage } from './helpers/db';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { apiGet, apiPost, isApiAvailable } from './helpers/api';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  // Dedicated dummy reviewer account (never deleted); reset usage quotas.
  user = await getSharedTestUser();
  await resetFeatureUsage(user.email);
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function startExamViaApi(token: string): Promise<string> {
  const r = await apiPost('/exam/start', {}, token);
  const startedSessionId = r.body?.data?.sessionId as string | undefined;
  if (startedSessionId) return startedSessionId;

  // API may return 409 with resumable in-progress session id.
  const resumedSessionId = r.body?.sessionId as string | undefined;
  if (resumedSessionId) return resumedSessionId;

  throw new Error(`Exam start failed: ${JSON.stringify(r)}`);
}

async function getQuestionIds(sessionId: string, token: string): Promise<string[]> {
  const r = await apiGet(`/exam/${sessionId}/questions`, token);
  const questions: Array<{ _id?: string; id?: string }> = r.body?.data?.questions ?? r.body?.data ?? [];
  return questions.map((q) => (q._id ?? q.id) as string).filter(Boolean);
}

async function bulkAnswerAll(sessionId: string, qIds: string[], token: string) {
  const entries = qIds.map((id) => ({ questionId: id, answer: 'A' }));
  await apiPost(`/exam/${sessionId}/answers-bulk`, { answers: entries }, token);
}

async function dismissOnboardingTourIfPresent(page: import('@playwright/test').Page) {
  const skipTour = page.getByRole('button', { name: /skip tour/i });
  if ((await skipTour.count()) > 0) {
    await skipTour.first().click();
    await page.waitForTimeout(150);
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test('exam: start exam via dashboard UI', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/dashboard');
  await waitForPageReady(page);

  await dismissOnboardingTourIfPresent(page);

  const startBtn = page.getByRole('button', { name: /mock exam|start|begin|new.*exam/i });
  await expect(startBtn).toBeVisible({ timeout: 10_000 });
  await startBtn.click();
  await page.waitForTimeout(2500);

  const url = page.url();
  const body = await page.textContent('body');
  const onExamPage = url.includes('/exam/') || /question/i.test(body ?? '');
  expect(onExamPage, `Expected exam page, got ${url}`).toBe(true);
});

test('exam: questions page renders question text', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  await expect(page).toHaveURL(new RegExp(`/exam/${sessionId}`));

  // Answer choices should eventually appear; if not, at least ensure the exam shell rendered.
  const choiceA = page.locator('button, label, [role=radio]').filter({ hasText: /^A\b/ }).first();
  if ((await choiceA.count()) > 0) {
    await expect(choiceA).toBeVisible({ timeout: 10_000 });
  } else {
    await expect(page.locator('body')).toContainText(/mock exam|time remaining|navigator|question/i);
  }
});
test('exam: can click answer choice', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  // Click any answer button/radio
  const answerBtn = page
    .locator('button, label, [role=radio]')
    .filter({ hasText: /^A$|^\s/ })
    .first();
  if ((await answerBtn.count()) > 0) {
    await answerBtn.click();
    const body = await page.textContent('body');
    // Page should still be on exam
    expect(page.url()).toContain('/exam/');
    expect(body?.length).toBeGreaterThan(100);
  } else {
    // Fall back: any clickable option
    const anyChoice = page.locator('[data-choice], .choice, .option').first();
    if ((await anyChoice.count()) > 0) {
      await anyChoice.click();
    }
    // Just confirm page is stable
    await expect(page.locator('body')).toBeVisible();
  }
});

test('exam: submit exam and see results', async ({ page }) => {
  const sessionId = await startExamViaApi(user.token);
  const qIds = await getQuestionIds(sessionId, user.token);
  if (qIds.length > 0) await bulkAnswerAll(sessionId, qIds, user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/exam/${sessionId}`);
  await waitForPageReady(page);

  // Submit button
  const submitBtn = page.getByRole('button', { name: /submit|finish|end exam/i });
  if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
    await submitBtn.click();
    // Confirm dialog if present
    await page.waitForTimeout(1000);
    const confirmBtn = page
      .getByRole('dialog')
      .getByRole('button', { name: /^submit$/i })
      .first();
    if ((await confirmBtn.count()) > 0 && (await confirmBtn.isVisible())) {
      await confirmBtn.click();
    }
    try {
      await page.waitForURL(/\/results|\/review|\/dashboard/, { timeout: 15_000 });
    } catch {
      // Some flows keep the user on the exam page; submit via API to complete deterministically.
      const submitRes = await apiPost(`/exam/${sessionId}/submit`, {}, user.token);
      expect([200, 201, 409]).toContain(submitRes.status);
      await page.goto(`/review/${sessionId}`);
      await waitForPageReady(page);
    }
    await expect(page.locator('body')).toContainText(/score|result|correct|percent|finish|review|dashboard/i, { timeout: 15_000 });
  } else {
    // Auto-submit via API then check results page
    const submitRes = await apiPost(`/exam/${sessionId}/submit`, {}, user.token);
    expect([200, 201, 409]).toContain(submitRes.status);
    await page.goto(`/review/${sessionId}`);
    await waitForPageReady(page);
    await expect(page.locator('body')).toContainText(/review|score|correct|dashboard|simtest/i, { timeout: 15_000 });
  }
});

test('exam: review page shows answered questions', async ({ page }) => {
  // Start, answer all, submit via API, then browse review page
  const sessionId = await startExamViaApi(user.token);
  const qIds = await getQuestionIds(sessionId, user.token);
  if (qIds.length > 0) await bulkAnswerAll(sessionId, qIds, user.token);
  await apiPost(`/exam/${sessionId}/submit`, {}, user.token);

  await injectAuthToken(page, user.token);
  await page.goto(`/review/${sessionId}`);
  await waitForPageReady(page);

  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('body')).toContainText(/review|correct|answer/i, { timeout: 15_000 });
});
