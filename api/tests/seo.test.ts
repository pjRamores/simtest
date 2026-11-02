import { describe, expect, it } from 'vitest';
import { canonicalUrl, listIndexablePaths, PAGE_SEO, type SeoOverride, TRACKING_PARAM_PREFIXES } from '@simtest/shared';
import { buildStaticSitemapEntries, renderAdsTxt, renderRobotsTxt, renderSitemapXml, ROBOTS_DISALLOW } from '../src/seo.js';

const SITE = 'https://www.simtest.uk';

describe('canonicalUrl', () => {
  it('preserves the root path', () => {
    expect(canonicalUrl('/', SITE)).toBe(`${SITE}/`);
  });

  it('strips trailing slash on non-root paths', () => {
    expect(canonicalUrl('/contact/', SITE)).toBe(`${SITE}/contact`);
    expect(canonicalUrl('/blog/foo/', SITE)).toBe(`${SITE}/blog/foo`);
  });

  it('strips all known tracking parameters', () => {
    const url = canonicalUrl('/contact?utm_source=newsletter&utm_medium=email&fbclid=abc&ref=twitter&keep=me', SITE);
    expect(url).toBe(`${SITE}/contact?keep=me`);
  });

  it('removes the query string entirely when only tracking params remain', () => {
    const url = canonicalUrl('/?utm_source=x&gclid=y', SITE);
    expect(url).toBe(`${SITE}/`);
  });

  it('treats tracking-param matching case-insensitively', () => {
    const url = canonicalUrl('/path?UTM_Source=x', SITE);
    expect(url).toBe(`${SITE}/path`);
  });

  it('trims trailing slashes on the site URL', () => {
    expect(canonicalUrl('/foo', 'https://example.com/')).toBe('https://example.com/foo');
  });

  it('exposes a non-empty tracking-prefix list', () => {
    expect(TRACKING_PARAM_PREFIXES.length).toBeGreaterThan(3);
    expect(TRACKING_PARAM_PREFIXES).toContain('utm_');
  });
});

describe('page registry', () => {
  it('marks all spec-listed indexable pages as indexable in the registry', () => {
    const required = ['/', '/login', '/register', '/practice', '/leaderboard', '/terms', '/privacy', '/contact'];
    for (const p of required) {
      expect(PAGE_SEO[p], `expected ${p} in PAGE_SEO`).toBeDefined();
      expect(PAGE_SEO[p].indexable, `expected ${p} to be indexable`).toBe(true);
    }
  });

  it('marks private/auth pages as non-indexable', () => {
    const privatePaths = [
      '/dashboard',
      '/stats',
      '/settings',
      '/profile',
      '/exam/:sessionId',
      '/results/:sessionId',
      '/review/:sessionId',
      '/verify-email',
      '/reset-password',
      '/recover-account',
    ];
    for (const p of privatePaths) {
      expect(PAGE_SEO[p], `expected ${p} in PAGE_SEO`).toBeDefined();
      expect(PAGE_SEO[p].indexable, `expected ${p} to NOT be indexable`).toBe(false);
    }
  });

  it('excludes dynamic-segment paths from listIndexablePaths', () => {
    const paths = listIndexablePaths().map((p) => p.path);
    expect(paths.some((p) => p.includes(':'))).toBe(false);
  });
});
describe('buildStaticSitemapEntries', () => {
  it('returns one entry per indexable page', () => {
    const entries = buildStaticSitemapEntries(SITE);
    const indexable = listIndexablePaths();
    expect(entries.length).toBe(indexable.length);
  });

  it('sorts entries by priority descending so the landing page is first', () => {
    const entries = buildStaticSitemapEntries(SITE);
    expect(entries[0]?.loc).toBe(`${SITE}/`);
  });

  it('respects per-path noIndex overrides', () => {
    const overrides: SeoOverride[] = [
      {
        path: '/contact',
        noIndex: true,
        updatedAt: new Date().toISOString(),
      },
    ];
    const entries = buildStaticSitemapEntries(SITE, overrides);
    expect(entries.some((e) => e.loc === `${SITE}/contact`)).toBe(false);
  });

  it('prefixes every entry with the site origin', () => {
    const entries = buildStaticSitemapEntries(SITE);
    for (const e of entries) {
      expect(e.loc.startsWith(SITE)).toBe(true);
    }
  });
});

describe('renderSitemapXml', () => {
  it('renders a valid XML document with one <url> per entry', () => {
    const xml = renderSitemapXml([
      { loc: `${SITE}/`, changefreq: 'daily', priority: 1.0 },
      { loc: `${SITE}/contact`, changefreq: 'monthly', priority: 0.4 },
    ]);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset>');
    expect(xml).toContain(`<loc>${SITE}/</loc>`);
    expect(xml).toContain('<changefreq>daily</changefreq>');
    expect(xml).toContain('<priority>1.0</priority>');
    expect(xml).toContain(`<loc>${SITE}/contact</loc>`);
    expect(xml).toContain('</urlset>');
    expect((xml.match(/<url>/g) ?? []).length).toBe(2);
  });

  it('escapes XML special characters in loc', () => {
    const xml = renderSitemapXml([{ loc: `${SITE}/path?a=b&c=d` }]);
    expect(xml).toContain('&amp;');
    expect(xml).not.toContain('?a=b&c=d');
  });
});

describe('renderRobotsTxt', () => {
  const body = renderRobotsTxt(SITE);

  it('starts with a wildcard user-agent', () => {
    expect(body.split('\n')[0]).toBe('User-agent: *');
  });

  it('emits a Disallow line for every entry in ROBOTS_DISALLOW', () => {
    for (const path of ROBOTS_DISALLOW) {
      expect(body).toContain(`Disallow: ${path}`);
    }
  });

  it('publishes a sitemap reference', () => {
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it('disallows the private admin/api/exam areas', () => {
    expect(body).toContain('Disallow: /admin/');
    expect(body).toContain('Disallow: /api/');
    expect(body).toContain('Disallow: /exam/');
    expect(body).toContain('Disallow: /dashboard');
  });
});

describe('renderAdsTxt', () => {
  it('returns a comment placeholder when no publisher ID is configured', () => {
    const body = renderAdsTxt(null);
    expect(body.startsWith('#')).toBe(true);
    expect(body).toContain('ADSENSE_PUBLISHER_ID');
  });

  it('renders the IAB-spec ads.txt line for a configured publisher ID', () => {
    const body = renderAdsTxt('ca-pub-1234567890123456');
    expect(body).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
  });

  it('accepts a bare pub-XXX publisher ID without the ca- prefix', () => {
    const body = renderAdsTxt('pub-9999999999999999');
    expect(body).toBe('google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0\n');
  });
});
