import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { requireSessionAccess } from '../../../src/examHelpers.js';
import handler from '../../../functions/exam/answer-bulk.js';

vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examHelpers.js')>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

const rawRequireSession = vi.mocked(requireSessionAccess);
const mockRequireSession = {
  mockResolvedValue: (v: any) => rawRequireSession.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSession.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};
describe('POST /exam/:sessionId/answer-bulk handler', () => {
  const sessionOid = new ObjectId();
  const userOid = new ObjectId();
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 405 for non-POST methods', async () => {
    mockRequireSession.mockResolvedValue(null as any);
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
  });

  it('returns 400 when answers payload is not an array', async () => {
    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }) });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { answers: 'not-an-array' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/answers array required/i);
  });

  it('returns 200 with count 0 when empty answers array is sent', async () => {
    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }) });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { answers: [] } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.count).toBe(0);
  });

  it('returns 400 when more than 500 answers are submitted at once', async () => {
    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }) });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const oversized = Array.from({ length: 501 }, () => ({
      questionId: new ObjectId().toString(),
      answer: 'A' as const,
    }));
    const req = makeMockRequest({ method: 'POST', body: { answers: oversized } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/too many/i);
  });

  it('returns 400 when session is not in progress', async () => {
    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue({ status: 'completed' }) });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const q = new ObjectId();
    const req = makeMockRequest({
      method: 'POST',
      body: { answers: [{ questionId: q.toString(), answer: 'A' }] },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/not in progress/i);
  });
  it('silently drops entries with invalid questionIds or malformed answers', async () => {
    const validId = new ObjectId();
    const sessionsColl = makeCollection({
      findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }),
      bulkWrite: vi.fn().mockResolvedValue({ modifiedCount: 1 }),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({
      method: 'POST',
      body: {
        answers: [
          { questionId: validId.toString(), answer: 'A' }, // valid
          { questionId: 'bad-id', answer: 'B' }, // invalid id → dropped
          { questionId: new ObjectId().toString(), answer: 123 }, // malformed answer → dropped
        ],
      },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    // Only one valid operation should have been issued
    const bulkWriteOps = sessionsColl.bulkWrite.mock.calls[0][0];
    expect(bulkWriteOps).toHaveLength(1);
    expect(bulkWriteOps[0].updateOne.filter('questions.questionId').toString()).toBe(validId.toString());
  });

  it('persists all valid answers in one bulkWrite call and reports modified count', async () => {
    const ids = [new ObjectId(), new ObjectId(), new ObjectId()];
    const sessionsColl = makeCollection({
      findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }),
      bulkWrite: vi.fn().mockResolvedValue({ modifiedCount: 3 }),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({
      method: 'POST',
      body: {
        answers: [
          { questionId: ids[0].toString(), answer: 'A', timeSpent: 10 },
          { questionId: ids[1].toString(), answer: 'C', timeSpent: 20 },
          { questionId: ids[2].toString(), answer: null, timeSpent: 5 },
        ],
      },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.saved).toBe(true);
    expect((res.body as any).data.count).toBe(3);
    expect(sessionsColl.bulkWrite.mock.calls[0][0]).toHaveLength(3);
  });
});
