import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import handler from '../functions/sync/answers.js';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getDb: vi.fn(),
})));

vi.mock('../src/auth.js', () => ({
  requireUser: mocks.requireUser,
}));

vi.mock('../src/db.js', () => ({
  getDb: mocks.getDb,
}));

vi.mock('../src/examRequest.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/examRequest.js')>();
  return { ...actual, getExamDbForRequest: mocks.getDb };
});
describe('sync answers conflict edge cases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireUser.mockResolvedValue({ _id: new ObjectId() } as never);
  });

  it('returns 409 conflict when session is already submitted', async () => {
    const sessionId = new ObjectId();
    const findOne = vi.fn().mockResolvedValue({
      _id: sessionId,
      userId: new ObjectId(),
      status: 'completed',
      questions: [],
    });

    mocks.getDb.mockResolvedValue({
      collection: vi.fn().mockReturnValue({ findOne }),
    } as never);

    const req = makeMockRequest({
      method: 'POST',
      body: { sessionId: sessionId.toHexString(), answers: [] },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(409);
    expect((res.body as { conflictType: string }).conflictType).toBe('already_submitted');
  });

  it('skips stale offline answers when server answer is newer', async () => {
    const userId = new ObjectId();
    const sessionId = new ObjectId();
    const questionId = new ObjectId();
    const now = Date.now();

    mocks.requireUser.mockResolvedValue({ _id: userId } as never);

    const findOne = vi.fn().mockResolvedValue({
      _id: sessionId,
      userId,
      status: 'in_progress',
      questions: [
        {
          questionId,
          answeredAt: new Date(now),
          userAnswer: 'D',
        },
      ],
    });

    const updateOne = vi.fn().mockResolvedValue({ modifiedCount: 1 });
    const insertOne = vi.fn().mockResolvedValue({ insertedId: new ObjectId() });

    mocks.getDb.mockResolvedValue({
      collection: vi.fn((name: string) => {
        if (name === 'exam_sessions') return { findOne, updateOne };
        if (name === 'sync_queue') return { insertOne };
        return { findOne, updateOne, insertOne };
      }),
    } as never);

    const req = makeMockRequest({
      method: 'POST',
      body: {
        sessionId: sessionId.toHexString(),
        answers: [
          {
            questionId: questionId.toHexString(),
            answer: 'A',
            timeSpent: 12,
            answeredAt: new Date(now - 60_000).toISOString(),
          },
        ],
      },
    });

    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(updateOne).not.toHaveBeenCalled();
    expect(insertOne).not.toHaveBeenCalled();

    const body = res.body as {
      data: {
        answersAccepted: number;
        answersSkipped: number;
        conflicts: Array<{ reason: string }>;
      },
    };

    expect(body.data.answersAccepted).toBe(0);
    expect(body.data.answersSkipped).toBe(1);
    expect(body.data.conflicts[0]?.reason).toBe('server_newer');
  });
});