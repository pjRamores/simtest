/**
 * Admin page traversal + link health (admin role).
 *
 * Visits every admin route: list/index pages render with healthy content,
 * same-origin links resolve to real pages, and no console errors, failed
 * requests, broken images, or horizontal overflow occur. Detail pages are
 * reached through real IDs collected from list pages (no guessing).
 * Read-only: navigations are GETs only, nothing is created or mutated.
 */
import { expect, test, type Page } from '@playwright/test';
import { getSharedAdminUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { isApiAvailable } from './helpers/api';
import { assertPageHealthy, collectPageIssues, internalLinkTargets } from './helpers/traverse';

let admin: TestUser | null;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  admin = await getSharedAdminUser();
  test.skip(!admin, 'no shared admin user (set E2E_ADMIN_PASSWORD to enable admin specs)');
});

function authed(page: Page): TestUser {
  if (!admin) throw new Error('admin user missing');
  return admin;
}

const NOT_FOUND_HEADING = /Page not found/i;
const ROUTE_ERROR_HEADING = /Page failed to load/i;

/** Visit a URL and assert it renders a real page (never 404/route-error). */
async function assertResolves(page: Page, target: string): Promise<void> {
  await page.goto(target);
  await waitForPageReady(page);
  await expect(page.locator('h1').getByText(NOT_FOUND_HEADING).first()).toHaveCount(0);
  await expect(page.locator('h1').getByText(ROUTE_ERROR_HEADING).first()).toHaveCount(0);
  const text = (await page.textContent('body')) ?? '';
  expect(text.trim().length, `blank page at ${target}`).toBeGreaterThan(50);
}

const SKIP_LINK = [/^mailto:/i, /^tel:/i, /\/logout/i, /signout/i, /\/auth\/callback/i];

async function crawlSeed(page: Page, seed: string, seen: Set<string>): Promise<string[]> {
  await page.goto(seed);
  await waitForPageReady(page);
  await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 15_000 });
  const targets = (await internalLinkTargets(page)).filter(
    (t) => t.startsWith('/') && !SKIP_LINK.some((re) => re.test(t)),
  );
  const fresh = targets.filter((t) => !seen.has(t));
  fresh.forEach((t) => seen.add(t));
  return fresh;
}

async function followLinks(page: Page, queue: string[], seen: Set<string>) {
  for (const target of queue) {
    if (seen.has(target)) continue;
    seen.add(target);
    await assertResolves(page, target);
    for (const next of (await internalLinkTargets(page)).filter(
      (t) => t.startsWith('/') && !SKIP_LINK.some((re) => re.test(t)),
    )) {
      if (!seen.has(next) && next.startsWith('/admin')) queue.push(next);
    }
  }
}

test('admin: core pages resolve and render healthily', async ({ page }) => {
  const user = authed(page);
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const seed of [
    '/admin',
    '/admin/analytics',
    '/admin/item-analysis',
    '/admin/questions',
    '/admin/questions/new',
    '/admin/questions/workflow',
    '/admin/questions/import-export',
    '/admin/question-sets',
    '/admin/exam-catalog',
    '/admin/scoring',
    '/admin/questions/media',
    '/admin/passages',
    '/admin/passages/new',
    '/admin/content-flags',
  ]) {
    queue.push(...(await crawlSeed(page, seed, seen)));
  }
  for (const target of queue) {
    if (!target.startsWith('/admin')) continue;
    await assertResolves(page, target);
    await assertPageHealthy(page, finishCollect, { skipOverflow: false });
  }
  const { consoleErrors } = finishCollect();
  expect(consoleErrors, `console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('admin: user, support and audit pages resolve', async ({ page }) => {
  const user = authed(page);
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const seed of [
    '/admin/users',
    '/admin/users/new',
    '/admin/support',
    '/admin/support/tickets',
    '/admin/support/merge',
    '/admin/support/identity-disputes',
    '/admin/data-requests',
    '/admin/audit-log',
    '/admin/security',
    '/admin/monitoring',
  ]) {
    queue.push(...(await crawlSeed(page, seed, seen)));
  }
  await followLinks(page, queue, seen);
  const { consoleErrors, failedRequests } = finishCollect();
  expect(consoleErrors, `console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
  expect(failedRequests, `failed requests:\n${failedRequests.join('\n')}`).toEqual([]);
});

test('admin: payments, features and study-plan pages resolve', async ({ page }) => {
  const user = authed(page);
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const seed of [
    '/admin/ads',
    '/admin/payment/config',
    '/admin/payment/submissions',
    '/admin/features',
    '/admin/promo-codes',
    '/admin/study-plans/templates',
    '/admin/study-plans/lessons',
    '/admin/study-plans/analytics',
    '/admin/exams',
    '/admin/practice-sessions',
    '/admin/gamification',
    '/admin/settings',
    '/admin/auth-providers',
  ]) {
    queue.push(...(await crawlSeed(page, seed, seen)));
  }
  await followLinks(page, queue, seen);
  const { consoleErrors, failedRequests } = finishCollect();
  expect(consoleErrors, `console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
  expect(failedRequests, `failed requests:\n${failedRequests.join('\n')}`).toEqual([]);
});

test('admin: help, seo, blog and email pages resolve', async ({ page }) => {
  const user = authed(page);
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const seed of [
    '/admin/help/articles',
    '/admin/help/contextual',
    '/admin/help/onboarding',
    '/admin/help/analytics',
    '/admin/seo',
    '/admin/blog',
    '/admin/blog/new',
    '/admin/email-camaigns',
    '/admin/email-camaigns/new',
  ]) {
    queue.push(...(await crawlSeed(page, seed, seen)));
  }
  await followLinks(page, queue, seen);
  const { consoleErrors, failedRequests } = finishCollect();
  expect(consoleErrors, `console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
  expect(failedRequests, `failed requests:\n${failedRequests.join('\n')}`).toEqual([]);
});
