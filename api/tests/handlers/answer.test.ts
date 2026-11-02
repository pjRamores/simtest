import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { requireSessionAccess } from '../../../src/examHelpers.js';
import handler from '../../../functions/exam/answer.js';

vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examHelpers.js')>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

const rawRequireSession = vi.mocked(requireSessionAccess);
const mockRequireSession = {
  mockResolvedValue: (v: any) => rawRequireSession.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSession.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};
describe('POST /exam/:sessionId/answer handler', () => {
  const sessionOid = new ObjectId();
  const userOid = new ObjectId();
  const qId = new ObjectId();

  function makeDb(sessionStatus: string | null, matchedCount = 1) {
    const sessionsColl = makeCollection({
      findOne: vi.fn().mockResolvedValue(sessionStatus ? { status: sessionStatus } : null),
      updateOne: vi.fn().mockResolvedValue({ matchedCount }),
    });
    return makeMockDb({ exam_sessions: sessionsColl });
  }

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

  it('returns 400 when questionId is missing', async () => {
    const db = makeDb('in_progress');
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { answer: 'A' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/questionId/i);
  });

  it('returns 400 when questionId is not a valid ObjectId', async () => {
    const db = makeDb('in_progress');
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { questionId: 'not-valid-id', answer: 'A' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/questionId/i);
  });

  it('returns 400 when the answer payload is malformed', async () => {
    const db = makeDb('in_progress');
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { questionId: qId.toString(), answer: 123 } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/invalid answer/i);
  });

  it('returns 404 when session does not exist', async () => {
    const db = makeDb(null);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { questionId: qId.toString(), answer: 'A' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/session not found/i);
  });

  it('returns 400 when session is already completed', async () => {
    const db = makeDb('completed');
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { questionId: qId.toString(), answer: 'B' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/not in progress/i);
  });
  it('returns 404 when question is not part of this session', async () => {
    const db = makeDb('in_progress', 0); // matchedCount 0 means question not found in session
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST', body: { questionId: qId.toString(), answer: 'D' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/not in session/i);
  });

  it('saves answer and returns 200 success', async () => {
    const sessionsColl = makeCollection({
      findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }),
      updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({
      method: 'POST',
      body: { questionId: qId.toString(), answer: 'B', timeSpent: 25 },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.saved).toBe(true);

    const updateArgs = sessionsColl.updateOne.mock.calls[0];
    expect(updateArgs[1].$set['questions.$.userAnswer']).toBe('B');
    expect(updateArgs[1].$set['questions.$.timeSpent']).toBe(25);
    expect(updateArgs[1].$set['questions.$.answeredAt']).toBeInstanceOf(Date);
  });

  it('accepts null answer (clearing a previous selection)', async () => {
    const sessionsColl = makeCollection({
      findOne: vi.fn().mockResolvedValue({ status: 'in_progress' }),
      updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({
      method: 'POST',
      body: { questionId: qId.toString(), answer: null },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const updateArgs = sessionsColl.updateOne.mock.calls[0];
    expect(updateArgs[1].$set['questions.$.userAnswer']).toBeNull();
  });
});
