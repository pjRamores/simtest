/**
 * Legacy-URL redirect tests (reviewer role).
 *
 * Unprefixed exam routes redirect to the active exam's canonical
 * /:examSlug/... URL while preserving the reviewee gate. Uses the shared
 * user; no exam starts, so no quota is consumed.
 */
import { expect, test } from '@playwright/test';
import { getSharedTestUser, type TestUser } from './helpers/user';
import { injectAuthToken, waitForPageReady } from './helpers/ui';
import { isApiAvailable } from './helpers/api';
import { assertPageHealthy, collectPageIssues } from './helpers/traverse';

let user: TestUser;

test.beforeAll(async () => {
  const apiUp = await isApiAvailable();
  if (!apiUp) test.skip();
  user = await getSharedTestUser();
});

// [legacy URL, expected canonical prefix, text proving real render]
const LEGACY_CASES: [string, RegExp, RegExp][] = [
  ['/dashboard', /\/upcat\/dashboard/, /dashboard|mock exam|recent/i],
  ['/stats', /\/upcat\/stats/, /stat|performance|overview/i],
  ['/leaderboard', /\/upcat\/leaderboard/, /leaderboard|rank/i],
  ['/practice', /\/upcat\/practice/, /practice|mode/i],
  ['/practice/stats', /\/upcat\/practice\/stats/, /stat|performance|practice/i],
  ['/practice-test/configure', /\/upcat\/practice-test\/configure/, /practice|mode|config/i],
  ['/mock-exam', /\/upcat\/mock-exam/, /analy|study.?plan|performance|overview/i],
  ['/study-plan', /\/upcat\/study-plan$/, /study plan|diagnostic|session|setup/i],
  ['/study-plan/setup', /\/upcat\/study-plan\/setup/, /study plan|setup|diagnostic/i],
  ['/study-plan/calendar', /\/upcat\/study-plan\/calendar/, /calendar|schedule|session|day/i],
  ['/study-plan/analytics', /\/upcat\/study-plan\/analytics/, /analy|progress|performance|overview/i],
  ['/study-plan/settings', /\/upcat\/study-plan\/settings/, /setting|reminder|preference|notif/i],
  ['/profile', /\/upcat\/profile/, /level|achievement|trophy|streak|profile/i],
  ['/subjects/mathematics', /\/upcat\/subjects\/mathematics/, /math|subject/i],
];

for (const [legacy, canonical, text] of LEGACY_CASES) {
  test(`legacy ${legacy} redirects to canonical slug URL`, async ({ page }) => {
    await injectAuthToken(page, user.token);
    const finishCollect = collectPageIssues(page);
    await page.goto(legacy);
    await waitForPageReady(page);
    await expect(page).toHaveURL(canonical, { timeout: 15_000 });
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 10_000 });
    await assertPageHealthy(page, finishCollect, { expectText: text });
  });
}

test('legacy session URLs preserve the session id through redirect', async ({ page }) => {
  await injectAuthToken(page, user.token);
  const finishCollect = collectPageIssues(page);
  // Fake-but-well-formed ids: the redirect must preserve them; the app then
  // handles the unknown session gracefully (edge behavior covered in 17).
  await page.goto('/exam/000000000000000000000000');
  await waitForPageReady(page);
  await expect(page).toHaveURL(/\/upcat\/exam\/000000000000000000000000/, { timeout: 15_000 });
  // Unknown session => API 404 is the *correct* behavior here, not a failure.
  await assertPageHealthy(page, finishCollect, {
    allowedFailures: [/\/api\/exam\/.*404/, /404.*\/api\//],
  });
});
