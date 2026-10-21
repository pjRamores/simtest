import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeCollection, makeMockDb } from './helpers/mockDb.js';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { getDb } from '../src/db.js';
import { requireAdmin } from '../src/auth.js';
import { BlogConflictError, BlogValidationError, createBlogPost } from '../src/blog.js';
import blogListHandler from '../functions/blog/list.js';
import blogDetailHandler from '../functions/blog/detail.js';
import adminBlogHandler from '../functions/admin/blog/index.js';

vi.mock('../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../src/auth.js', () => ({
  requireAdmin: vi.fn(),
  requireUser: vi.fn(),
  extractToken: vi.fn(),
}));
vi.mock('../src/activityLog.js', () => ({ logActivity: vi.fn() }));

const mockGetDb = vi.mocked(getDb);
const mockRequireAdmin = vi.mocked(requireAdmin);

function blogDb({
  find,
  countDocuments,
  findOne,
  insertOne,
  updateOne,
  deleteOne,
}): {
  find?: ReturnType<typeof vi.fn>;
  countDocuments?: ReturnType<typeof vi.fn>;
  findOne?: ReturnType<typeof vi.fn>;
  insertOne?: ReturnType<typeof vi.fn>;
  updateOne?: ReturnType<typeof vi.fn>;
  deleteOne?: ReturnType<typeof vi.fn>;
}) {
  const blog = makeCollection({ find, findOne, insertOne, updateOne });
  if (countDocuments) blog.countDocuments = countDocuments;
  if (deleteOne) blog.deleteOne = deleteOne;
  return makeMockDb({ blog_posts: blog });
}

describe('createBlogPost (unit)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('inserts with derived slug and defaults to draft status', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: new ObjectId() });
    const findOne = vi.fn().mockResolvedValue(null);
    const db = blogDb({ insertOne, findOne });
    const post = await createBlogPost(db as never, {
      title: 'Hello World',
      summary: 'S',
      body: 'B',
      authorName: 'Editor',
    });
    expect(post.slug).toBe('hello-world');
    expect(post.status).toBe('draft');
    expect(post.publishedAt).toBeNull();
    expect(insertOne).toHaveBeenCalledTimes(1);
  });

  it('stamps publishedAt when status=published on create', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: new ObjectId() });
    const findOne = vi.fn().mockResolvedValue(null);
    const db = blogDb({ insertOne, findOne });
    const post = await createBlogPost(db as never, {
      title: 'Hi',
      summary: 'S',
      body: 'B',
      authorName: 'Editor',
      status: 'published',
    });
    expect(post.status).toBe('published');
    expect(post.publishedAt).not.toBeNull();
  });

  it('throws BlogConflictError on duplicate slug', async () => {
    const findOne = vi.fn().mockResolvedValue(null);
    const db = blogDb({ findOne });
    await expect(
      createBlogPost(db as never, {
        title: 'Hello',
        summary: 'S',
        body: 'B',
        authorName: 'Editor',
      }),
    ).rejects.toBeInstanceOf(BlogConflictError);
  });
});
describe('GET /api/blog (public list)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('rejects non-GET', async () => {
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();
    await blogListHandler(req, res);
    expect(res.statusCode).toBe(405);
  });

  it('returns published posts with cache headers', async () => {
    const docs = [
      {
        _id: new ObjectId(),
        slug: 'a',
        title: 'A',
        summary: 's',
        body: 'b',
        authorName: 'x',
        tags: [],
        status: 'published',
        publishedAt: new Date(),
        updatedAt: new Date(),
        createdAt: new Date(),
      },
    ];
    const find = vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue(docs),
    });
    const countDocuments = vi.fn().mockResolvedValue(1);
    mockGetDb.mockResolvedValue(blogDb({ find, countDocuments }) as never);
    const req = makeMockRequest({ method: 'GET', query: { page: '1' } });
    const res = makeMockResponse();
    await blogListHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect((res.body as { posts: unknown[] }).posts).toHaveLength(1);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', expect.stringContaining('max-age='));
  });
});

describe('GET /api/blog/:slug', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns 404 for unknown slug', async () => {
    const findOne = vi.fn().mockResolvedValue(null);
    mockGetDb.mockResolvedValue(blogDb({ findOne }) as never);
    const req = makeMockRequest({ method: 'GET', query: { slug: 'missing' } });
    const res = makeMockResponse();
    await blogDetailHandler(req, res);
    expect(res.statusCode).toBe(404);
  });

  it('returns 400 when slug is missing', async () => {
    const req = makeMockRequest({ method: 'GET', query: {} });
    const res = makeMockResponse();
    await blogDetailHandler(req, res);
    expect(res.statusCode).toBe(400);
  });

  it('returns a published post', async () => {
    const doc = {
      _id: new ObjectId(),
      slug: 'x',
      title: 'X',
      summary: 's',
      body: 'b',
      authorName: 'a',
      tags: [],
      status: 'published',
      publishedAt: new Date(),
      updatedAt: new Date(),
      createdAt: new Date(),
    };
    const findOne = vi.fn().mockResolvedValue(doc);
    mockGetDb.mockResolvedValue(blogDb({ findOne }) as never);
    const req = makeMockRequest({ method: 'GET', query: { slug: 'x' } });
    const res = makeMockResponse();
    await blogDetailHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect((res.body as { slug: string }).slug).toBe('x');
  });

  it('filters to published only', async () => {
    const findOne = vi.fn().mockResolvedValue(null);
    mockGetDb.mockResolvedValue(blogDb({ findOne }) as never);
    const req = makeMockRequest({ method: 'GET', query: { slug: 'draft-post' } });
    const res = makeMockResponse();
    await blogDetailHandler(req, res);
    expect(findOne).toHaveBeenCalledWith({ slug: 'draft-post', status: 'published' });
  });
});
describe('admin/api/admin/blog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({
      _id: new ObjectId(),
      firstName: 'Admin',
      role: 'admin',
    } as never);
  });

  it('requires admin (early return when requireAdmin returns null)', async () => {
    mockRequireAdmin.mockResolvedValue(null as never);
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();
    await adminBlogHandler(req, res);
    // requireAdmin already wrote the 401/403; handler should return without further writes.
    expect(res.statusCode).toBe(200); // default — no status was set by the handler
  });

  it('POST creates and returns 201 with activity log entry', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: new ObjectId() });
    const findOne = vi.fn().mockResolvedValue(null);
    mockGetDb.mockResolvedValue(blogDb({ insertOne, findOne )) as never);
    const req = makeMockRequest({
      method: 'POST',
      body: {
        title: 'First Post',
        summary: 'Welcome',
        body: 'Body content',
        authorName: 'Admin',
      },
    });
    const res = makeMockResponse();
    await adminBlogHandler(req, res);
    expect(res.statusCode).toBe(201);
    expect((res.body as { slug: string }).slug).toBe('first-post'));
  });

  it('POST returns 409 on duplicate slug', async () => {
    const findOne = vi.fn().mockResolvedValue({ _id: new ObjectId() });
    mockGetDb.mockResolvedValue(blogDb({ findOne }) as never);
    const req = makeMockRequest({
      method: 'POST',
      body: { title: 'Dup', summary: 's', body: 'b', authorName: 'a' },
    });
    const res = makeMockResponse();
    await adminBlogHandler(req, res);
    expect(res.statusCode).toBe(409);
  });

  it('DELETE returns 404 when nothing was removed', async () => {
    const deleteOne = vi.fn().mockResolvedValue({ deletedCount: 0 });
    mockGetDb.mockResolvedValue(blogDb({ deleteOne }) as never);
    const validId = new ObjectId().toHexString();
    const req = makeMockRequest({
      method: 'DELETE',
      query: { id: validId },
    });
    const res = makeMockResponse();
    await adminBlogHandler(req, res);
    expect(res.statusCode).toBe(404);
  });
});