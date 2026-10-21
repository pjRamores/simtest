import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from './helpers/mockDb.js';
import { getDb } from '../src/db.js';
import sitemapHandler from '../functions/seo/sitemap.js';
import robotsHandler from '../functions/seo/robots.js';
import adsTxtHandler from '../functions/seo/ads-txt.js';
import pageMetaHandler from '../functions/seo/page-meta.js';
import redirectHandler from '../functions/seo/redirect-lookup.js';

vi.mock('../src/db.js', () => ({ getDb: vi.fn() })));

const mockGetDb = vi.mocked(getDb);
describe('seo public handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.ADSENSE_PUBLISHER_ID;
  });
})
it('GET /sitemap rejects non-GET methods', async () => {
  const req = makeMockRequest({ method: 'POST' });
  const res = makeMockResponse();
  await sitemapHandler(req, res);
  expect(res.statusCode).toBe(405);
});

it('GET /sitemap renders XML with at least the landing page', async () => {
  const overridesColl = makeCollection({
    find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ seo_overrides: overridesColl }) as never);
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await sitemapHandler(req, res);
  expect(res.statusCode).toBe(200);
  expect(res.send).toHaveBeenCalled();
  const xml = (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
  expect(xml).toContain('<urlset');
  expect(xml).toContain('<loc>');
});

it('GET /sitemap survives DB failures by serving the static registry', async () => {
  mockGetDb.mockRejectedValue(new Error('db down'));
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await sitemapHandler(req, res);
  expect(res.statusCode).toBe(200);
});

it('GET /robots serves the wildcard User-agent and a Sitemap line', async () => {
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await robotsHandler(req, res);
  expect(res.statusCode).toBe(200);
  const body = (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Sitemap:');
  expect(body).toContain('Disallow: /admin/');
});

it('GET /ads.txt emits placeholder when no publisher id is set', async () => {
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await adsTxtHandler(req, res);
  expect(res.statusCode).toBe(200);
  const body = (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
  expect(body.startsWith('#')).toBe(true);
});

it('GET /ads.txt emits the IAB line when a publisher id is configured', async () => {
  process.env.ADSENSE_PUBLISHER_ID = 'ca-pub-1111222233334444';
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await adsTxtHandler(req, res);
  const body = (res.send as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
  expect(body).toBe('google.com, pub-1111222233334444, DIRECT, f08c47fec0942fa0\n');
});
```

it('GET /page-meta normalizes path and returns null for unknown paths', async () => {
  const overridesColl = makeCollection({
    findOne: vi.fn().mockResolvedValue(null),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ seo_overrides: overridesColl }) as never);
  const req = makeMockRequest({ method: 'GET', query: { path: 'contact/' } });
  const res = makeMockResponse();
  await pageMetaHandler(req, res);
  expect(res.statusCode).toBe(200);
  const body = res.body as { data: { path: string; override: null } };
  expect(body.data.path).toBe('/contact');
  expect(body.data.override).toBeNull();
  expect(overridesColl.findOne).toHaveBeenCalledWith({ path: '/contact' });
});

it('GET /page-meta returns the override when present', async () => {
  const override = {
    path: '/contact',
    title: 'Custom title',
    updatedAt: new Date().toISOString(),
  };
  const overridesColl = makeCollection({
    findOne: vi.fn().mockResolvedValue(override),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ seo_overrides: overridesColl }) as never);
  const req = makeMockRequest({ method: 'GET', query: { path: '/contact' } });
  const res = makeMockResponse();
  await pageMetaHandler(req, res);
  const body = res.body as { data: { override: { title: string } } };
  expect(body.data.override.title).toBe('Custom title');
});
it('GET /redirect returns the active redirect, normalizing source', async () => {
  const redirect = {
    _id: new ObjectId(),
    source: '/old',
    destination: '/practice',
    type: 301,
    isActive: true,
    createdAt: 'x',
    updatedAt: 'x',
  };

  const redirectsColl = makeCollection({
    findOne: vi.fn().mockResolvedValue(redirect),
  });

  mockGetDb.mockResolvedValue(makeMockDb({ url_redirects: redirectsColl }) as never);
  const req = makeMockRequest({ method: 'GET', query: { from: '/OLD/' } });
  const res = makeMockResponse();
  await redirectHandler(req, res);
  expect(res.statusCode).toBe(200);
  const body = res.body as { data: { source: string; redirect: { destination: string } } };
  expect(body.data.source).toBe('/old');
  expect(body.data.redirect.destination).toBe('/practice');
  expect(redirectsColl.findOne).toHaveBeenCalledWith({
    source: '/old',
    isActive: true,
  });
});

it("GET /redirect returns 400 when 'from' is missing", async () => {
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await redirectHandler(req, res);
  expect(res.statusCode).toBe(400);
});
});