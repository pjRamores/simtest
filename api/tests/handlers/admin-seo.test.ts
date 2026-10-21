import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import handler from '../../../functions/admin/seo/index.js';

vi.mock('../../src/auth.js', () => ({
  requireAdmin: vi.fn(),
  requireUser: vi.fn(),
  extractToken: vi.fn(),
}));
vi.mock('../../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../../src/activityLog.js', () => ({ logActivity: vi.fn() })');

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockGetDb = vi.mocked(getDb);
describe('admin SEO handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockRequireAdmin.mockResolvedValue({
      _id: new ObjectId(),
      email: 'a@b.test',
      firstName: 'A',
      lastName: 'B',
      role: 'admin',
      isActive: true,
      isVerified: true,
    } as never);
  });
}
it('rejects unknown resource', async () => {
  mockGetDb.mockResolvedValue(makeMockDb() as never);
  const req = makeMockRequest({ method: 'GET', query: { resource: 'bogus' } });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(400);
});

it('GET overrides returns pages annotated with defaults + override', async () => {
  const overridesColl = makeCollection({
    find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ seo_overrides: overridesColl }) as never);
  const req = makeMockRequest({
    method: 'GET',
    query: { resource: 'overrides' },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(200);
  const body = res.body as { success: boolean; data: { pages: unknown[] } };
  expect(body.success).toBe(true);
  expect(Array.isArray(body.data.pages)).toBe(true);
  expect(body.data.pages.length).toBeGreaterThan(5);
});

it("PUT overrides validates that path starts with '/'", async () => {
  mockGetDb.mockResolvedValue(makeMockDb() as never);
  const req = makeMockRequest({
    method: 'PUT',
    query: { resource: 'overrides' },
    body: {
      path: '/contact',
      title: 'New title',
      description: 'New desc',
      keywords: ['a', 'b'],
      noIndex: true,
    },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(200);
  expect(updateOne).toHaveBeenCalledTimes(1);
  const [filter, update] = updateOne.mock.calls[0];
  expect(filter).toEqual({ path: '/contact' });
  expect((update.$set as Record<string, unknown>).title).toBe('New title');
  expect((update.$set as Record<string, unknown>).noIndex).toBe(true);
});

it('POST redirects rejects duplicate sources', async () => {
  const findOne = vi.fn().mockResolvedValue({ _id: new ObjectId(), source: '/old' });
  const insertOne = vi_fn();
  const redirectsColl = makeCollection({ findOne, insertOne });
  mockGetDb.mockResolvedValue(makeMockDb({ url_redirects: redirectsColl }) as never);
  const req = makeMockRequest({
    method: 'POST',
    query: { resource: 'redirects' },
    body: { source: '/old', destination: '/new', type: 301 },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(409);
  expect(insertOne).not.toHaveBeenCalled();
});

it('POST redirects creates a 301 by default with normalized source', async () => {
  const findOne = vi_fn().mockResolvedValue(null);
  const insertOne = vi_fn().mockResolvedValue({ insertedId: new ObjectId() });
  const redirectsColl = makeCollection({ findOne, insertOne });
  mockGetDb.mockResolvedValue(makeMockDb({ url_redirects: redirectsColl }) as never);
  const req = makeMockRequest({
    method: 'POST',
    query: { resource: 'redirects' },
    body: { source: '/Legacy-Path/', destination: '/practice' },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(201);
  expect(insertOne).toHaveBeenCalledTimes(1);
  const inserted = insertOne.mock.calls[0][0] as Record<string, unknown>;
  expect(inserted.source).toBe('/legacy-path');
  expect(inserted.type).toBe(301);
  expect(inserted.isActive).toBe(true);
});
```
it('POST redirects rejects when source and destination collapse to same path', async () => {
  mockGetDb.mockResolvedValue(makeMockDb() as never);
  const req = makeMockRequest({
    method: 'POST',
    query: { resource: 'redirects' },
    body: { source: '/foo', destination: '/foo' },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(400);
});

it('DELETE redirects requires a valid ObjectId', async () => {
  mockGetDb.mockResolvedValue(makeMockDb() as never);
  const req = makeMockRequest({
    method: 'DELETE',
    query: { resource: 'redirects', id: 'not-an-id' },
  });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(400);
});

it('GET sitemap-status returns counts', async () => {
  const overridesColl = makeCollection({
    find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ seo_overrides: overridesColl }) as never);
  const req = makeMockRequest({
    method: 'GET',
    query: { resource: 'sitemap-status' },
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(200);
    const body = res.body as { data: { totalIndexablePages: number; pagesInSitemap: number } };
    expect(body.data.totalIndexablePages).toBeGreaterThan(5);
    expect(body.data.pagesInSitemap).toBe(body.data.totalIndexablePages);
  });
});
}} ) ;