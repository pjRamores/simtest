/**
 * SEO smoke tests for public pages.
 *
 * Validates that every indexable public route renders:
 * - The spec'd <title>
 * - A meaningful <meta name="description">
 * - A canonical <link>
 * - robots="index,follow"
 * - Open-Graph + Twitter card meta
 *
 * Also asserts that private/auth pages emit `noindex,nofollow`,
 * and that /sitemap.xml + /robots.txt are reachable through the
 * Vercel rewrites / lambda aliases.
 */
import { expect, type Page, test } from '@playwright/test';

type Indexable = {
  path: string;
  /** Substring (case-insensitive) the document title must contain. */
  titleIncludes: RegExp;
  /** Substring the meta description must contain. */
  descriptionIncludes: RegExp;
};

const INDEXABLE_PAGES: Indexable[] = [
  {
    path: '/',
    titleIncludes: /simtest/i,
    descriptionIncludes: /practice|exam/i,
  },
  {
    path: '/login',
    titleIncludes: /login.*simtest/i,
    descriptionIncludes: /log in|continue|practicing/i,
  },
  {
    path: '/register',
    titleIncludes: /create account/i,
    descriptionIncludes: /create an account|practice exams|mock tests/i,
  },
  {
    path: '/terms',
    titleIncludes: /terms and conditions/i,
    descriptionIncludes: /terms and conditions|upcat practice platform/i,
  },
  {
    path: '/privacy',
    titleIncludes: /privacy policy/i,
    descriptionIncludes: /privacy|protects your data/i,
  },
  {
    path: '/contact',
    titleIncludes: /contact us/i,
    descriptionIncludes: /contact|bug reports|partnerships/i,
  },
];

async function metaContent(page: Page, selector: string): Promise<string | null> {
  const contents = await page.locator(selector).evaluateAll((nodes) => nodes.map((n) => n.getAttribute('content')).filter((v): v is string => Boolean(v && v.trim().length > 0)));
  if (contents.length === 0) return null;
  // Helmet tags should win over static index.html defaults.
  return contents[contents.length - 1] ?? null;
}
for (const { path, titleIncludes, descriptionIncludes } of INDEXABLE_PAGES) {
  test(`seo: ${path} renders spec'd meta tags`, async ({ page }) => {
    if (path === '/login' || path === '/register') {
      await page.route('**/api/status', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              ok: true,
              maintenance: { isEnabled: false },
              registration: { isOpen: true, allowEmailSignup: true },
            },
          })
        });
      });
    }

    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');
    // react-helmet-async updates head asynchronously after mount — wait a tick.
    await expect.poll(async () => await page.title(), { timeout: 15_000 }).toMatch(titleIncludes);

    const description = await metaContent(page, 'meta[name="description"]');
    expect(description, `${path} missing meta description`).toBeTruthy();
    expect(description ?? '').toMatch(descriptionIncludes);

    await expect
      .poll(async () => (await metaContent(page, 'meta[name="robots"]')) ?? '', {
        timeout: 15_000,
      })
      .toMatch(/index.*follow/i);

    const canonical = await page.locator('link[rel="canonical"]').first().getAttribute('href');
    expect(canonical, `${path} missing canonical link`).toBeTruthy();
    if (path === '/') {
      expect(canonical).toMatch(/\/$/);
    } else {
      expect(canonical).toContain(path);
      // No trailing slash on non-root canonical URLs.
      expect(canonical?.endsWith('/')).toBeFalsy();
    }

    // Open Graph
    expect(await metaContent(page, 'meta[property="og:title"]')).toBeTruthy();
    expect(await metaContent(page, 'meta[property="og:description"]')).toBeTruthy();
    expect(await metaContent(page, 'meta[property="og:type"]')).toBeTruthy();
    expect(await metaContent(page, 'meta[property="og:url"]')).toBeTruthy();
    expect(await metaContent(page, 'meta[property="og:image"]')).toBeTruthy();

    // Twitter
    expect(await metaContent(page, 'meta[name="twitter:card"]')).toBeTruthy();
    expect(await metaContent(page, 'meta[name="twitter:title"]')).toBeTruthy();
  });
}

test('seo: protected routes redirect unauthenticated users to login metadata', async ({ page }) => {
  for (const path of ['/practice', '/leaderboard']) {
    await page.goto(path);
    await page.waitForURL('**/login');
    await expect.poll(async () => await page.title(), { timeout: 15_000 }).toMatch(/login/i);
    const robots = await metaContent(page, 'meta[name="robots"]');
    expect(robots ?? '').toMatch(/index.*follow/i);
  }
});

const NOINDEX_PAGES = ['/forgot-password', '/recover-account', '/support/guest'];
for (const path of NOINDEX_PAGES) {
  test(`seo: ${path} is marked noindex`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('domcontentloaded');
    await expect.poll(async () => await metaContent(page, 'meta[name="robots"]'), { timeout: 15_000 }).toMatch(/noindex/i);
  });
}

test('seo: landing page emits Organization, WebApplication, and FAQ JSON-LD', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  // Wait for helmet to inject the script tags.
  await expect.poll(async () => await page.locator('script[type="application/ld+json"]').count(), { timeout: 15_000 }).toBeGreaterThanOrEqual(3);
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = blocks
    .map((b) => {
      try {
        return (JSON.parse(b) as { '@type'?: string })['@type'];
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  expect(types).toEqual(expect.arrayContaining(['EducationalOrganization', 'WebApplication', 'FAQPage']));
});
test('seo: subject page emits Breadcrumb and Course JSON-LD', async ({ page }) => {
  await page.goto('/upcat/subjects/mathematics');
  await page.waitForLoadState('domcontentloaded');
  await expect.poll(async () => await page.locator('script[type="application/ld+json"]').count(), { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  const types = blocks
    .map((b) => {
      try {
        return (JSON.parse(b) as { '@type'?: string })['@type'];
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'Course']));
});

test('seo: canonical URL strips known tracking parameters', async ({ page }) => {
  await page.goto('/contact?utm_source=newsletter&utm_medium=email&keep=me');
  await page.waitForLoadState('domcontentloaded');
  await expect.poll(async () => page.locator('link[rel="canonical"]').first().getAttribute('href'), { timeout: 15_000 }).not.toMatch(/utm_/i);
  const canonical = await page.locator('link[rel="canonical"]').first().getAttribute('href');
  expect(canonical).toContain('/contact');
  expect(canonical).toContain('keep=me');
});

test('seo: /sitemap.xml is reachable and lists the landing page', async ({ page }) => {
  const res = await page.request.get('/sitemap.xml');
  expect(res.ok()).toBeTruthy();
  const body = await res.text();
  expect(body).toContain('<urlset');
  expect(body).toMatch(/<loc>https?:\/\/[^<]+\/<\/loc>/);
});

test('seo: /robots.txt blocks private routes and links the sitemap', async ({ page }) => {
  const res = await page.request.get('/robots.txt');
  expect(res.ok()).toBeTruthy();
  const body = await res.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Disallow: /admin/');
  expect(body).toContain('Disallow: /api/');
  expect(body).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);
});

test('seo: /ads.txt is reachable (placeholder or IAB line)', async ({ page }) => {
  const res = await page.request.get('/ads.txt');
  expect(res.ok()).toBeTruthy();
  const body = await res.text();
  // Either a placeholder comment or a real Google line.
  expect(body).toMatch(/(^#.*|google\.com,)/m);
});

test('seo: footer exposes subject area links for crawlers', async ({ page }) => {
  await page.goto('/upcat');
  await page.waitForLoadState('domcontentloaded');
  await expect(page.locator('footer a[href="/upcat/subjects/mathematics"]')).toHaveCount(1);
  await expect(page.locator('footer a[href="/upcat/subjects/science"]')).toHaveCount(1);
});
