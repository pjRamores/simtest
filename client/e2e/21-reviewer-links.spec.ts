/**
 * Reviewer broken-link sweep (reviewee role).
 *
 * Crawls every reviewer-reachable page, collects same-origin links, and
 * visits each unique target asserting it renders a real page (never the
 * 404 view or a route error). One mock-exam start + one practice start per
 * run cover the session-player/results/review links; everything else is
 * quota-free traversal on the shared user.
 */
import { expect, test, type Page } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { resetFeatureUsage } from './helpers/db';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { apiGet, apiPost, isApiAvailable } from './helpers/api';
import { collectPageIssues, internalLinkTargets, sameOriginAnchors } from './helpers/traverse';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  // Dedicated dummy reviewer account (never deleted); reset usage quotas.
  user = await getSharedTestUser();
  await resetFeatureUsage(user.email);
});

// Links that must never be followed by an automated crawl: auth/token flows,
// destructive or state-changing endpoints, and external actions.
const SKIP_PATTERNS = [
  /\/logout/i,
  /signout/i,
  /\/verify-email/i,
  /\/reset-password/i,
  /\/recover-account/i,
  /\/auth\/callback/i,
  /\/unsubscribe/i,
  /\/account\/deletion/i,
  /^mailto:/i,
  /^tel:/i,
];

function shouldFollow(target: string): boolean {
  if (SKIP_PATTERNS.some((re) => re.test(target))) return false;
  // Only same-exam or global app paths; external origins are filtered by internalLinkTargets.
  return target.startsWith('/');
}

/** A followed link must render a real page: no 404 view, no route error. */
async function assertResolves(page: Page, target: string): Promise<void> {
  await page.goto(target);
  await waitForPageReady(page);
  await expect(page.locator('h1').getByText('Page not found', { exact: true })).toHaveCount(0);
  await expect(page.locator('h1').getByText('Page failed to load', { exact: true })).toHaveCount(0);
  // Real render: some heading or substantial content, not a blank shell.
  const text = (await page.textContent('body')) ?? '';
  expect(text.trim().length, `blank page at ${target}`).toBeGreaterThan(50);
}

async function crawlSeed(page: Page, seed: string, seen: Set<string>): Promise<string[]> {
  await page.goto(seed);
  await waitForPageReady(page);
  const targets = (await internalLinkTargets(page)).filter(shouldFollow);
  const fresh = targets.filter((t) => !seen.has(t));
  fresh.forEach((t) => seen.add(t));
  return fresh;
}

test('reviewer links: static pages resolve', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const seen = new Set<string>();
  const seeds = [
    '/upcat',
    '/upcat/dashboard',
    '/upcat/profile',
    '/upcat/mock-exam',
    '/upcat/stats',
    '/upcat/leaderboard',
    '/upcat/practice',
    '/upcat/practice-test/configure',
    '/upcat/practice/stats',
    '/upcat/study-plan',
    '/upcat/study-plan/setup',
    '/upcat/study-plan/calendar',
    '/upcat/study-plan/analytics',
    '/upcat/study-plan/settings',
    '/upcat/terms',
    '/upcat/privacy',
    '/upcat/contact',
    '/upcat/help',
    '/settings',
    '/settings/payments',
    '/support',
    '/pricing',
    '/payment/success',
    '/payment/processing',
    '/payment/failed',
    '/payment/cancelled',
  ];
  const queue: string[] = [];
  for (const seed of seeds) {
    queue.push(...(await crawlSeed(page, seed, seen)));
  }
  // Follow each discovered link once (skip session-id URLs here; covered below).
  for (const target of [...queue]) {
    if (/\/exam\/[^/]+\/|\/results\/[^/]+\/|\/review\/[^/]+\/|\/practice\/[^/]{8,}|\/support\/[^/]+\/|\/payment\/[^/]+\//.test(target + '/')) continue;
    await assertResolves(page, target);
  }
  const { consoleErrors, failedRequests } = finishCollect();
  const report = `console errors:\n${consoleErrors.join('\n')}\nfailed requests:\n${failedRequests.join('\n')}`;
  expect(consoleErrors, `page issues during crawl:\n${report} during crawl:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('reviewer links: clicking links navigates to real pages', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  // Dismiss the cookie banner once so it never intercepts pointer events.
  await page.goto('/upcat/dashboard');
  await waitForPageReady(page);
  const acceptCookies = page.getByRole('button', { name: /accept/i });
  if ((await acceptCookies.count()) > 0) {
    await acceptCookies.first().click().catch(() => undefined);
  }

  const seeds = [
    '/upcat',
    '/upcat/dashboard',
    '/upcat/profile',
    '/upcat/stats',
    '/upcat/leaderboard',
    '/upcat/practice',
    '/upcat/practice-test/configure',
    '/upcat/practice/stats',
    '/upcat/study-plan',
    '/upcat/study-plan/setup',
    '/upcat/terms',
    '/upcat/privacy',
    '/upcat/contact',
    '/upcat/help',
    '/settings',
    '/settings/payments',
    '/support',
    '/pricing',
  ];
  const clicked = new Set<string>();
  let clicks = 0;
  const failures: string[] = [];
  for (const seed of seeds) {
    await page.goto(seed);
    await waitForPageReady(page);
    for (const { path, target } of await sameOriginAnchors(page)) {
      if (clicked.has(path) || !shouldFollow(path)) continue;
      if (target === '_blank') continue; // New tabs: href already proven by the goto crawl.
      if (/\/exam\/[^/]+|\/results\/[^/]+|\/review\/[^/]+|\/practice\/[^/]{8,}|\/support\/[^/]+|\/payment\/[^/]+/.test(path)) continue;
      clicked.add(path);
      const link = page.locator(`a[href="${path}"]`).first();
      if ((await link.count()) === 0) continue;
      try {
        await link.scrollIntoViewIfNeeded({ timeout: 5_000 });
        await link.click({ timeout: 10_000 });
        clicks++;
        await page.waitForLoadState('domcontentloaded', { timeout: 15_000 });
        const notFound = await page.locator('h1').getByText('Page not found', { exact: true }).count();
        const routeError = await page.locator('h1').getByText('Page failed to load', { exact: true }).count();
        if (notFound > 0 || routeError > 0) {
          failures.push(`click from ${seed} -> ${path}: landed on ${notFound > 0 ? '404' : 'route error'} page`);
        }
        await page.goBack();
        await waitForPageReady(page);
      } catch (e) {
        failures.push(`click from ${seed} -> ${path}: ${(e as Error).message.split('\n')[0]}`);
        await page.goto(seed).catch(() => undefined);
        await waitForPageReady(page);
      }
    }
  }
  expect(failures, `broken link clicks:\n${failures.join('\n')}`).toEqual([]);
  expect(clicked.size, `click pass covered too few unique links (clicks=${clicks})`).toBeGreaterThan(20);
  expect(clicks, `too few actual clicks (found=${clicked.size})`).toBeGreaterThan(15);
  const { consoleErrors, failedRequests } = finishCollect();
  const report =
    `--- console errors (${consoleErrors.length}) ---\n${consoleErrors.join('\n')}` +
    `\n--- failed requests (${failedRequests.length}) ---\n${failedRequests.join('\n')}`;
  expect(consoleErrors, `click pass issues on reviewer pages:\n${report}`).toEqual([]);
  expect(failedRequests, `click pass issues on reviewer pages:\n${report}`).toEqual([]);
});

test('reviewer links: support ticket detail resolves', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const listed = await apiGet('/support/tickets', user.token);
  const items = (listed.body as { data?: { items?: { ticketNumber?: string }[] } })?.data?.items ?? [];
  let ticketNumber = items.find((t) => t.ticketNumber)?.ticketNumber;
  if (!ticketNumber) {
    const created = await apiPost(
      '/support/tickets',
      { type: 'general_support', subject: 'Link crawl ticket', description: 'Created by reviewer link sweep.', priority: 'low' },
      user.token,
    );
    ticketNumber =
      (created.body as { data?: { ticketNumber?: string } })?.data?.ticketNumber ?? undefined;
  }
  expect(ticketNumber, 'expected a ticket number').toBeTruthy();
  const seen = new Set<string>();
  const fresh = await crawlSeed(page, `/support/${ticketNumber}`, seen);
  for (const target of fresh) {
    await assertResolves(page, target);
  }
  await assertResolves(page, `/support/${ticketNumber}`);
  const { consoleErrors, failedRequests } = finishCollect();
  const report = `console errors:\n${consoleErrors.join('\n')}\nfailed requests:\n${failedRequests.join('\n')}`;
  expect(consoleErrors, `page issues during crawl:\n${report}:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('reviewer links: mock-exam player, results and review resolve', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const started = await apiPost('/exam/start', {}, user.token);
  const sessionId =
    (started.body as { data?: { sessionId?: string } })?.data?.sessionId ??
    (started.body as { sessionId?: string })?.sessionId;
  expect(sessionId, `exam start failed: ${JSON.stringify(started.body).slice(0, 200)}`).toBeTruthy();

  const seen = new Set<string>();
  const examTargets = await crawlSeed(page, `/upcat/exam/${sessionId}`, seen);
  for (const target of examTargets) {
    if (/\/exam\/[^/]+/.test(target)) continue;
    await assertResolves(page, target);
  }

  // Answer + submit via API to unlock results/review links.
  const qRes = await apiGet(`/exam/${sessionId}/questions`, user.token);
  const questions: Array<{ _id?: string; id?: string }> =
    (qRes.body as { data?: { questions?: { _id?: string }[] } })?.data?.questions ??
    ((qRes.body as { data?: unknown[] })?.data as { _id?: string }[] ?? []);
  const entries = questions
    .map((q) => q._id ?? q.id)
    .filter(Boolean)
    .map((questionId) => ({ questionId: questionId as string, answer: 'A' }));
  if (entries.length > 0) {
    await apiPost(`/exam/${sessionId}/answers-bulk`, { answers: entries }, user.token);
  }
  await apiPost(`/exam/${sessionId}/submit`, {}, user.token);

  for (const target of [`/upcat/results/${sessionId}`, `/upcat/review/${sessionId}`]) {
    await assertResolves(page, target);
    for (const t of (await internalLinkTargets(page)).filter(shouldFollow)) {
      if (seen.has(t)) continue;
      seen.add(t);
      if (/\/exam\/[^/]+|\/results\/[^/]+|\/review\/[^/]+/.test(t)) continue;
      await assertResolves(page, t);
    }
  }
  const { consoleErrors, failedRequests } = finishCollect();
  const report = `console errors:\n${consoleErrors.join('\n')}\nfailed requests:\n${failedRequests.join('\n')}`;
  expect(consoleErrors, `page issues during crawl:\n${report}:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('reviewer links: practice session resolves', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  await apiPost('/practice/bootstrap', { count: 5 }, user.token);
  const started = await apiPost(
    '/practice/start',
    { mode: 'mixed', maxQuestions: 5, newCardsLimit: 5 },
    user.token,
  );
  const sessionId = (started.body as { data?: { sessionId?: string } })?.data?.sessionId;
  expect(sessionId, `practice start failed: ${JSON.stringify(started.body).slice(0, 200)}`).toBeTruthy();

  const seen = new Set<string>();
  const targets = await crawlSeed(page, `/upcat/practice/${sessionId}`, seen);
  for (const target of targets) {
    if (/\/practice\/[^/]{8,}/.test(target)) continue;
    await assertResolves(page, target);
  }
  const { consoleErrors, failedRequests } = finishCollect();
  const report = `console errors:\n${consoleErrors.join('\n')}\nfailed requests:\n${failedRequests.join('\n')}`;
  expect(consoleErrors, `page issues during crawl:\n${report}:\n${consoleErrors.join('\n')}`).toEqual([]);
});
