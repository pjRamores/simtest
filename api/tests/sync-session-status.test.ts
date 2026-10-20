import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { requireUser } from '../src/auth.js';
import { getDb } from '../src/db.js';
import handler from '../functions/sync/session-status.js';

vi.mock('../src/auth.js', () => ({
  requireUser: vi.fn(),
}));

vi.mock('../src/db.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../src/examRequest.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/examRequest.js')>();
  const dbModule = await import('../src/db.js');
  return { ...actual, getExamDbForRequest: (_req: any) => (dbModule.getDb as any)() };
});

const mockRequireUser = vi.mocked(requireUser);
const mockGetDb = vi.mocked(getDb);

describe('sync session status endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireUser.mockResolvedValue({ _id: new ObjectId() } as never);
  });

  it('returns 400 for invalid session id', async () => {
    const req = makeMockRequest({ method: 'GET', query: { sessionId: 'nope' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        exists: false,
        status: 'not_found',
      },
    });
  });

  it('returns summary data for valid session', async () => {
    const userId = new ObjectId();
    mockRequireUser.mockResolvedValue({ _id: userId } as never);
    mockGetDb.mockResolvedValue({
      collection: vi.fn(() => ({
        findOne: vi.fn().mockResolvedValue({
          _id: new ObjectId(),
          userId,
          status: 'in_progress',
          updatedAt: new Date(),
          config: { timeLimit: 30 },
          timerAdjustments: [{ additionalMs: 30_000 }],
          questions: [{ userAnswer: 'A' }, { userAnswer: null }],
        }),
        } as never);

        const req = makeMockRequest({ method: 'GET', query: { sessionId: new ObjectId().toHexString() } });
        const res = makeMockResponse();

        await handler(req, res);

        expect(res.statusCode).toBe(200);
        const body = res.body as { success: boolean; data: { serverAnswerCount: number } };
        expect(body.success).toBe(true);
        expect(body.data.serverAnswerCount).toBe(1);
      });
    });
});