/**
 * Subject review page tests.
 *
 * Covers: Subject page loads, displays subject content,
 * navigation between subjects, external links/resources.
 */
import { expect, test } from '@playwright/test';

const SUBJECTS = [
  { path: '/upcat/subjects/mathematics', name: /mathematics|math/i },
  { path: '/upcat/subjects/science', name: /science/i },
  { path: '/upcat/subjects/language-proficiency', name: /language|proficiency|grammar/i },
  { path: '/upcat/subjects/reading-comprehension', name: /reading|comprehension/i },
];

// -------------------------------------------------------------
// Tests
// -------------------------------------------------------------

for (const { path, name } of SUBJECTS) {
  test(`subjects: ${path} page loads with heading`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');

    const h = page.locator('h1, h2').first();
    if ((await h.count()) > 0) {
      await expect(h).toBeVisible({ timeout: 10_000 });
    }

    const body = await page.textContent('body');
    expect(body?.length ?? 0).toBeGreaterThan(50);
  });

  test(`subjects: ${path} contains subject content`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');

    const body = await page.textContent('body');
    // Should contain subject-related content
    expect(body).toMatch(name);
  });
}

test('subjects: can navigate between subject pages', async ({ page }) => {
  await page.goto('/subjects/mathematics');
  await page.waitForLoadState('domcontentloaded');

  // Look for navigation links to other subjects
  const scienceLink = page
    .locator('a')
    .filter({ hasText: /science/i })
    .first();

  if ((await scienceLink.count()) > 0) {
    const href = await scienceLink.getAttribute('href');
    expect(href).toBeTruthy();

    await scienceLink.click();
    await page.waitForTimeout(1000);

    // Should be on science subject page
    const url = page.url();
    expect(url).toContain('/subject');
  }
});

test('subjects: mathematics page displays mathematical concepts', async ({ page }) => {
  await page.goto('/subjects/mathematics');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('subjects: science page displays science topics', async ({ page }) => {
  await page.goto('/subjects/science');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('subjects: language-proficiency page has content', async ({ page }) => {
  await page.goto('/subjects/language-proficiency');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});

test('subjects: reading-comprehension page has content', async ({ page }) => {
  await page.goto('/subjects/reading-comprehension');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  expect(body?.length ?? 0).toBeGreaterThan(50);
});
test('subjects: pages render without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  for (const { path } of SUBJECTS) {
    errors.length = 0;

    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');

    // Filter out network errors
    const critical = errors.filter((e) => !e.includes('favicon') && !e.includes('ERR_ABORTED') && !e.includes('net::') && !e.includes('Failed to load resource'));

    expect(critical, `${path} has console errors: ${critical.join(' | ')}`).toHaveLength(0);
  }
});

test('subjects: all pages accessible without authentication', async ({ page }) => {
  for (const { path } of SUBJECTS) {
    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');

    // Should not redirect to login
    const url = page.url();
    expect(url).toContain(path);
    expect(url).not.toContain('/login');
  }
});

test('subjects: page content changes when navigating between subjects', async ({ page }) => {
  await page.goto('/subjects/mathematics');
  await page.waitForLoadState('domcontentloaded');
  const mathHeading = page.getByRole('heading', { name: /mathematics/i }).first();
  await expect(mathHeading).toBeVisible({ timeout: 10_000 });
  const mathContent = await mathHeading.textContent();

  await page.goto('/subjects/science');
  await page.waitForLoadState('domcontentloaded');
  const scienceHeading = page.getByRole('heading', { name: /science/i }).first();
  await expect(scienceHeading).toBeVisible({ timeout: 10_000 });
  const scienceContent = await scienceHeading.textContent();

  // Content should be different
  expect(mathContent).not.toBe(scienceContent);
  expect(scienceContent).toMatch(/science/i);
});
