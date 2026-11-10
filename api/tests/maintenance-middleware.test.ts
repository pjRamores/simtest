import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { getDb } from '../src/db.js';
import { buildMaintenanceStatus } from '../src/maintenance.js';
import { maintenanceMiddleware } from '../src/maintenanceMiddleware.js';

vi.mock('../src/db.js', () => ({
  getDb: vi.fn(),
}));

vi.mock('../src/maintenance.js', () => ({
  buildMaintenanceStatus: vi.fn(),
}));

const mockGetDb = vi.mocked(getDb);
const mockBuildMaintenanceStatus = vi.mocked(buildMaintenanceStatus);

function makeReqRes() {
  const req = makeMockRequest({ method: 'GET' }) as never as Parameters<typeof maintenanceMiddleware>[0] & { path: string };
  req.path = '/api/health';
  const res = makeMockResponse() as never as Parameters<typeof maintenanceMiddleware>[1];
  const next = vi.fn() as Parameters<typeof maintenanceMiddleware>[2];
  return { req, res, next };
}

describe('maintenanceMiddleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls next() instead of rejecting when the maintenance lookup fails', async () => {
    mockGetDb.mockRejectedValue(new Error('Command find requires authentication'));
    const { req, res, next } = makeReqRes();

    await expect(maintenanceMiddleware(req, res, next)).resolves.toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('calls next() and sets the maintenance header when the lookup succeeds', async () => {
    mockGetDb.mockResolvedValue({} as never);
    mockBuildMaintenanceStatus.mockResolvedValue({
      isActive: false,
      currentWindow: null,
      upcoming: null,
      showBanner: false,
      bannerMessage: null,
      countdownTo: null,
    } as never);
    const { req, res, next } = makeReqRes();

    await maintenanceMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.setHeader).toHaveBeenCalledWith('X-Maintenance-Mode', 'false');
  });
});
