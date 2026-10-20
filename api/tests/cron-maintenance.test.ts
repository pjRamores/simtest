import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import autoStartHandler from '../functions/cron/maintenance-auto-start.js';
import autoEndHandler from '../functions/cron/maintenance-auto-end.js';

const mocks = vi.hoisted(() => ({
  requireCronAuth: vi.fn(),
  getDb: vi.fn(),
  activateMaintenanceWindow: vi.fn(),
  completeMaintenanceWindow: vi.fn(),
}));

vi.mock('../src/cronAuth.js', () => ({
  requireCronAuth: mocks.requireCronAuth,
}));

vi.mock('../src/db.js', () => ({
  getDb: mocks.getDb,
})));

vi.mock('../src/maintenance.js', () => ({
  activateMaintenanceWindow: mocks.activateMaintenanceWindow,
  completeMaintenanceWindow: mocks.completeMaintenanceWindow,
}));

describe('maintenance cron handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireCronAuth.mockReturnValue(true);
  });

  it('auto-start activates due windows and captures conflicts', async () => {
    const win1 = { _id: new ObjectId() };
    const win2 = { _id: new ObjectId() };
    const toArray = vi.fn().mockResolvedValue([win1, win2]);
    const limit = vi.fn().mockReturnValue({ toArray });
    const sort = vi.fn().mockReturnValue({ limit });
    const find = vi.fn().mockReturnValue({ sort });

    mocks.getDb.mockResolvedValue({
      collection: vi.fn().mockReturnValue({ find }),
    } as never);

    mocks.activateMaintenanceWindow.mockResolvedValueOnce({ activeSessions: 2, sessionsExtended: 1 }).mockRejectedValueOnce(new Error('Maintenance window activation conflict'));

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await autoStartHandler(req, res);

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        status: { $in: ['scheduled', 'warning'] },
        'config.autoStart': true,
      }),
    );
    expect(mocks.activateMaintenanceWindow).toHaveBeenCalledTimes(2);
    expect(res.statusCode).toBe(200);

    const body = res.body as {
      success: boolean;
      data: { started: number; errors: Array<{ error: string }} };
    };
    expect(body.success).toBe(true);
    expect(body.data.started).toBe(1);
    expect(body.data.errors).toHaveLength(1);
    expect(body.data.errors[0]?.error).toContain('conflict');
  });

  it('auto-end completes due windows', async () => {
    const win = { _id: new ObjectId() };
    const toArray = vi.fn().mockResolvedValue([win]);
    const limit = vi.fn().mockReturnValue({ toArray });
    const sort = vi.fn().mockReturnValue({ limit });
    const find = vi.fn()..mockReturnValue({ sort });

    mocks.getDb.mockResolvedValue({
      collection: vi.fn().mockReturnValue({ find }),
    } as never);
    mocks.completeMaintenanceWindow.mockResolvedValue(undefined);

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await autoEndHandler(req, res);

    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        status: { $in: ['active', 'extending'] },
        'config.autoEnd': true,
        'config.requireManualEnd': { $ne: true },
      }),
    );
    expect(mocks.completeMaintenanceWindow).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect((res.body as { data: { completed: number } }).data.completed).toBe(1);
  });
});