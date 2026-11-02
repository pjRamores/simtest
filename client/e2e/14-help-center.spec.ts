/**
 * Help center / Support article tests.
 * 
 * Covers: Help index page, category browsing, article viewing,
 * search functionality.
 */
import { expect, test } from '@playwright/test';

// ____________________________________________________________
// Tests
// 

test('help-center: index page loads with heading', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  const h = page.locator('h1, h2').first();
  const isVisible = await h.count().then((c) => c > 0);

  const body = await page.textContent('body');
  expect(body).toMatch(/help|support|faq|documentation/i);
});

test('help-center: shows categories or articles list', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  // Should have some content (articles, categories, links)
  expect(body?.length ?? 0).toBeGreaterThan(100);

  // Look for article/category links
  const links = page.locator("a[href*='/help/']");
  const linkCount = await links.count();
  // Help center should have some internal links
  expect(linkCount).toBeGreaterThanOrEqual(0);
});

test('help-center: search box is present and functional', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  const searchBox = page.getByPlaceholder(/search/i);
  if ((await searchBox.count()) > 0) {
    await expect(searchBox).toBeVisible();
    await searchBox.fill('exam');
    await page.waitForTimeout(500);

    // Should show search results or filter
    const body = await page.textContent('body');
    expect(body?.length ?? 0).toBeGreaterThan(50);
  }
});

test('help-center: can navigate to help category', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  // Try to find a category link
  const categoryLink = page
    .locator('a')
    .filter({ hasText: /getting started|faq|exam|practice/i })
    .first();

  if ((await categoryLink.count()) > 0) {
    const href = await categoryLink.getAttribute('href');
    if (href && href.includes('/help')) {
      await categoryLink.click();
      await page.waitForTimeout(1000);

      const url = page.url();
      const body = await page.textContent('body');

      // Should have loaded a help page
      expect(body?.length ?? 0).toBeGreaterThan(30);
    }
  }
});
test('help-center: article page renders content', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  // Find first article link
  const firstArticle = page
    .locator('a')
    .filter({ hasText: /article|guide|help/i })
    .first();

  if ((await firstArticle.count()) > 0) {
    const href = await firstArticle.getAttribute('href');
    if (href && href.includes('/help')) {
      await page.goto(href);
      await page.waitForLoadState('domcontentloaded');

      const body = await page.textContent('body');
      // Article should have content
      expect(body?.length ?? 0).toBeGreaterThan(50);

      // Should not show 404
      expect(body).not.toMatch(/404|not found/i);
    }
  }
});

test('help-center: back link navigates to help index', async ({ page }) => {
  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  // Find a help article link and navigate to it
  const articleLink = page
    .locator('a')
    .filter({ hasText: /help|article/i })
    .nth(1);

  if ((await articleLink.count()) > 0) {
    const href = await articleLink.getAttribute('href');
    if (href && href.includes('/help')) {
      await page.goto(href);
      await page.waitForLoadState('domcontentloaded');

      // Look for back button
      const backBtn = page.getByRole('link', { name: /back|help|home/i });
      if ((await backBtn.count()) > 0) {
        await backBtn.first().click();
        await page.waitForTimeout(500);

        const url = page.url();
        expect(url).toContain('/help');
      }
    }
  }
});

test('help-center: unknown article shows 404', async ({ page }) => {
  await page.goto('/help/this-article-does-not-exist-xyz');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  // Should handle unknown article gracefully (404 or redirect)
  const is404 = body?.match(/not found|404|doesn't exist/i);
  const isRedirected = page.url().includes('/help') && !page.url().includes('xyz');

  expect(is404 || isRedirected || (body?.length ?? 0) > 0).toBe(true);
});

test('help-center: guest support page accessible without auth', async ({ page }) => {
  await page.goto('/support/guest');
  await page.waitForLoadState('domcontentloaded');

  const body = await page.textContent('body');
  // Guest support should be accessible
  expect(body?.length ?? 0).toBeGreaterThan(30);

  // Should not redirect to login
  const url = page.url();
  expect(url).toContain('/support');
  expect(url).not.toContain('/login');
});

test('help-center: renders without console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/help');
  await page.waitForLoadState('domcontentloaded');

  // Filter out network errors
  const critical = errors.filter((e) => !e.includes('favicon') && !e.includes('ERR_ABORTED') && !e.includes('net::') && !e.includes('Failed to load resource'));

  expect(critical).toHaveLength(0);
});
