import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { getDb } from '../../src/db.js';
import { buildMaintenanceStatus } from '../../src/maintenance.js';
import handler from '../../functions/maintenance/status.js';

vi.mock('../../src/db.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../../src/maintenance.js', () => ({
  buildMaintenanceStatus: vi.fn(),
}));

const mockGetDb = vi.mock(getDb);
const mockBuildMaintenanceStatus = vi.mock(buildMaintenanceStatus);

describe('maintenance status endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns current maintenance status', async () => {
    mockGetDb.mockResolvedValue({} as never);
    mockBuildMaintenanceStatus.mockResolvedValue({
      isActive: true,
      currentWindow: {
        id: new ObjectId(),
        title: 'Scheduled update',
      },
      upcoming: null,
      showBanner: true,
      bannerMessage: 'Maintenance in progress',
      countdownTo: new Date(),
    } as never);

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { success: boolean; data: { isActive: boolean } };
    expect(body.success).toBe(true);
    expect(body.data.isActive).toBe(true);
  });

  it('rejects unsupported methods', async () => {
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
  });
});
