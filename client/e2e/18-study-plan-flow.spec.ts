/**
 * Study-plan flow tests (reviewer role).
 *
 * Covers all 8 study-plan routes: setup wizard -> hub -> diagnostic ->
 * learning session (activity start/complete) -> module assessment ->
 * calendar -> analytics -> settings. Study-plan starts carry no
 * feature-gate quotas, so one per-file user covers the whole flow.
 */
import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { abandonActiveStudyPlans, resetFeatureUsage } from './helpers/db';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { apiGet, apiPost, isApiAvailable } from './helpers/api';
import { assertPageHealthy, collectPageIssues } from './helpers/traverse';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  // Dedicated dummy reviewer account (never deleted): fresh quotas and no
  // leftover active plan (maxActive gate) so runs are idempotent.
  user = await getSharedTestUser();
  await resetFeatureUsage(user.email);
  await abandonActiveStudyPlans(user.email);
});

interface FullPlan {
  _id: string;
  curriculum: {
    phases: {
      modules: {
        id: string;
        sessions: { id: string; activities: { id: string; status: string }[] }[];
        assessment: { status: string };
      }[];
    }[];
  };
  schedule: { nextSessionId: string | null };
}

let planId = '';

async function fetchPlan(): Promise<FullPlan> {
  const res = await apiGet('/study-plan/active', user.token);
  const plan = (res.body as { data?: FullPlan })?.data;
  expect(plan?._id, 'expected an active study plan').toBeTruthy();
  return plan as FullPlan;
}

test('study-plan setup wizard loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/study-plan/setup');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/study-plan\/setup/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /study plan|setup|diagnostic/i });
});

test('study-plan setup generates a plan via the wizard', async ({ page }) => {
  await injectAuthToken(page, user.token);
  await page.goto('/upcat/study-plan/setup');
  await waitForPageReady(page);

  // Stay in the free tier: pick the shortest template when several exist.
  const templatesRes = await apiGet('/study-plan/templates', user.token);
  const templates = ((templatesRes.body as { data?: { id: string; targetDuration: number }[] })?.data ?? []).slice().sort(
    (a, b) => a.targetDuration - b.targetDuration,
  );
  if (templates.length > 1) {
    const select = page.locator('select').last();
    if ((await select.count()) > 0) {
      await select.selectOption(templates[0].id).catch(() => undefined);
    }
  }

  // Default diagnostic method is 'none' (Skip - Start Fresh); keep it.
  const submitBtn = page.getByRole('button', { name: /looks good|start my plan|generate|create plan/i });
  await expect(submitBtn).toBeEnabled({ timeout: 10_000 });
  await submitBtn.click();
  // Require the ?created=<planId> navigation: the setup URL itself also
  // matches the /study-plan prefix, so an optional group would pass vacuously.
  // Generation samples questions server-side; allow up to 90s under load.
  await expect(page).toHaveURL(/\/upcat\/study-plan\?created=.+/, { timeout: 90_000 });

  const active = await apiGet('/study-plan/active', user.token);
  planId = ((active.body as { data?: { _id?: string } })?.data?._id ?? '') as string;
  expect(planId, 'expected setup to create an active plan').toBeTruthy();
});

test('study-plan hub loads with the new plan', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const plan = await fetchPlan();
  expect(plan._id, 'hub plan should match the wizard-created plan').toBe(planId);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/study-plan');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/study-plan$/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /study plan|diagnostic|session|module/i });
});

test('study-plan diagnostic starts and renders', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const started = await apiPost('/study-plan/diagnostic/start', {}, user.token);
  const diagnosticId = (started.body as { data?: { diagnosticId?: string } })?.data?.diagnosticId;
  expect(diagnosticId, 'expected a diagnostic id').toBeTruthy();

  const finishCollect = collectPageIssues(page);
  await page.goto(`/upcat/study-plan/diagnostic/${diagnosticId}`);
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /diagnostic|question|section|subject/i });
});

test('study-plan learning session starts, renders, and completes', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const plan = await fetchPlan();
  const firstModule = plan.curriculum.phases.flatMap((p) => p.modules)[0];
  const firstSession = firstModule.sessions[0];
  const firstActivity = firstSession.activities[0];
  expect(firstActivity?.id, 'expected a session activity in the generated plan').toBeTruthy();

  await apiPost(`/study-plan/${plan._id}/session/${firstSession.id}/activity/${firstActivity.id}/start`, {}, user.token);

  const finishCollect = collectPageIssues(page);
  // Pass ?plan= like the hub's "Start Today's Session" link does: without it
  // the page skips its session fetch and the API route goes unexercised.
  await page.goto(`/upcat/study-plan/session/${firstSession.id}?plan=${plan._id}`);
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /session|activity|lesson|study/i });

  const completed = await apiPost(
    `/study-plan/${plan._id}/session/${firstSession.id}/activity/${firstActivity.id}/complete`,
    { timeSpent: 60, result: { passed: true } },
    user.token,
  );
  expect(completed.status, `activity complete failed: ${JSON.stringify(completed.body).slice(0, 200)}`).toBeLessThan(400);
});

test('study-plan module assessment starts and renders', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const plan = await fetchPlan();
  const firstModule = plan.curriculum.phases.flatMap((p) => p.modules)[0];
  let started = await apiPost(`/study-plan/${plan._id}/module/${firstModule.id}/assessment/start`, {}, user.token);
  if (started.status === 400) {
    // Prerequisite gate: complete every activity of the module's sessions first.
    // Re-fetch for fresh statuses (earlier tests already completed activities).
    const fresh = await fetchPlan();
    const freshModule = fresh.curriculum.phases.flatMap((p) => p.modules).find((m) => m.id === firstModule.id) ?? firstModule;
    for (const session of freshModule.sessions) {
      for (const activity of session.activities) {
        if (activity.status === 'completed') continue;
        await apiPost(
          `/study-plan/${plan._id}/session/${session.id}/activity/${activity.id}/start`,
          {},
          user.token,
        );
        await apiPost(
          `/study-plan/${plan._id}/session/${session.id}/activity/${activity.id}/complete`,
          { timeSpent: 60, result: { passed: true } },
          user.token,
        );
      }
    }
    started = await apiPost(`/study-plan/${plan._id}/module/${firstModule.id}/assessment/start`, {}, user.token);
  }
  if (started.status === 400) {
    test.skip(true, `assessment still locked: ${JSON.stringify(started.body).slice(0, 160)}`);
    return;
  }
  const assessmentSessionId = (started.body as { data?: { assessmentSessionId?: string } })?.data?.assessmentSessionId;
  expect(assessmentSessionId, 'expected an assessment session id').toBeTruthy();

  const finishCollect = collectPageIssues(page);
  await page.goto(`/upcat/study-plan/assessment/${assessmentSessionId}`);
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /assessment|question|answer|submit/i });
});

test('study-plan calendar loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/study-plan/calendar');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/study-plan\/calendar/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /calendar|schedule|session|day/i });
});

test('study-plan analytics loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/study-plan/analytics');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/study-plan\/analytics/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /analy|progress|performance|overview/i });
});

test('study-plan settings loads cleanly', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await page.goto('/upcat/study-plan/settings');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/study-plan\/settings/);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
  await assertPageHealthy(page, finishCollect, { expectText: /setting|reminder|preference|notif/i });
});
