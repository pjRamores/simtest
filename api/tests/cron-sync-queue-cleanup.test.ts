import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import handler from '../functions/cron/sync-queue-cleanup.js';

const mocks = vi.hoisted(() => ({
  requireCronAuth: vi.fn(),
  getDb: vi.fn(),
}));

vi.mock('../src/cronAuth.js', () => ({
  requireCronAuth: mocks.requireCronAuth,
}));

vi.mock('../src/db.js', () => ({
  getDb: mocks.getDb,
}));

describe('sync queue cleanup cron', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireCronAuth.mockReturnValue(true);
  });

  it('cleans expired and stale sync/recovery documents', async () => {
    const queueDeleteMany = vi.fn().mockResolvedValueOnce({ deletedCount: 3 }).mockResolvedValueOnce({ deletedCount: 7 });
    const recoveryDeleteMany = vi.fn().mockResolvedValue({ deletedCount: 5 });

    mocks.getDb.mockResolvedValue({
      collection: vi.fn((name: string) => {
        if (name === 'sync_queue') return { deleteMany: queueDeleteMany };
        if (name === 'session_recovery') return { deleteMany: recoveryDeleteMany };
        throw new Error(`unexpected collection ${name}`);
      }),
    } as never);

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(queueDeleteMany).toHaveBeenCalledTimes(2);
    expect(recoveryDeleteMany).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);

    const body = res.body as {
      success: boolean;
      data: { expiredQueueDeleted: number; staleQueueDeleted: number; staleRecoveryDeleted: number };
    };
    expect(body.success).toBe(true);
    expect(body.data.expiredQueueDeleted).toBe(3);
    expect(body.data.staleQueueDeleted).toBe(7);
    expect(body.data.staleRecoveryDeleted).toBe(5);
  });
});
