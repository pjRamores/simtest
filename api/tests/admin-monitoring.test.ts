import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { requireAdmin } from '../src/auth.js';
import { getDb } from '../src/db.js';
import { healthCheckRunner, summarizeHealth } from '../src/monitoring/health.js';
import { acknowledgeAlert } from '../src/monitoring/alerts.js';
import handler from '../functions/admin/monitoring/index.js';

vi.mock('../src/security/middleware.js', () => ({
    withSecurity: () => (handler: (req: unknown, res: unknown) => Promise<void>) => handler,
}));

vi.mock('../src/auth.js', () => ({
    requireAdmin: vi.fn(),
}));

vi.mock('../src/db.js', () => ({
    getDb: vi.fn(),
    getRawDb: vi.fn(),
}));

vi.mock('../src/monitoring/health.js', () => ({
    summarizeHealth: vi.fn(),
    healthCheckRunner: {
        getChecks: vi.fn(),
        runAll: vi.fn(),
        runCheck: vi.fn(),
        updateCheckConfig: vi.fn(),
    },
}));

vi.mock('../src/monitoring/alerts.js', async (importOriginal) => {
    const actual = await importOriginal();
    return { ...actual,
    acknowledledgeAlert: vi.fn(),
    resolveAlert: vi.fn(),
    silenceAlert: vi.fn(),
    fireAlert: vi.fn(),
    evaluateAlertRules: vi.fn(),
    defaultAlertRulesSeed: vi.fn(() => []),
    };
});

vi.mock('../src/monitoring/config.js', () => ({
    saveMonitoringConfig: vi.fn(),
}));

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockGetDb = vi.mocked(getDb);
const mockSummarizeHealth = vi.mocked(summarizeHealth);
const mockGetChecks = vi.mocked(healthCheckRunner.getChecks);
const mockAck = vi.mocked(acknowledgeAlert);
describe('admin monitoring endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({
      _id: new ObjectId(),
      role: 'admin',
      isActive: true,
      isVerified: true,
    } as never);
  });

  it('returns dashboard payload', async () => {
    const db = {
      collection: vi.fn((name: string) => {
        if (name === 'alerts') return { countDocuments: vi.fn().mockResolvedValue(2) };
        if (name === 'application_logs') {
          return {
            aggregate: vi.fn().mockReturnValue({
              toArray: vi.fn().mockResolvedValue([
                {
                  _id: 'error',
                  count: 1,
                },
              ]),
            }),
          };
        }
        if (name === 'metrics') {
          return {
            countDocuments: vi.fn().mockResolvedValue(10),
            find: vi.fn().mockReturnValue({
              project: vi.fn().mockReturnThis(),
              sort: vi.fn().mockReturnThis(),
              limit: vi.fn().mockReturnThis(),
              toArray: vi.fn().mockResolvedValue([{ histogram: { p95: 123 } }]),
            }),
          };
        }
        return { find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }) };
      })
    };

    mockGetDb.mockResolvedValue(db as never);
    mockSummarizeHealth.mockResolvedValue({ overall: 'healthy', checks: {} });
    mockGetChecks.mockResolvedValue([
      { checkId: 'a', currentStatus: 'healthy' },
      { checkId: 'b', currentStatus: 'degraded' },
      ] as never);

    const req = makeMockRequest({ method: 'GET', query: { resource: 'dashboard', range: '1h' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { success: boolean; data: { overview: { openAlerts: number } } };
    expect(body.success).toBe(true);
    expect(body.data.overview.openAlerts).toBe(2);
  });

  it('acknowledges alert via action endpoint', async () => {
    mockGetDb.mockResolvedValue({ collection: vi.fn() } as never);

    const req = makeMockRequest({
      method: 'PUT',
      query: { resource: 'alerts', action: 'acknowledge', id: 'ALT-1000' },
      body: { notes: 'ack' },
    });

    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(mockAck).toHaveBeenCalledTimes(1);
    expect(mockAck.mock.calls[0]?.[0]).toBe('ALT-1000');
  });

  it('returns 404 for unknown resource', async () => {
    mockGetDb.mockResolvedValue({ collection: vi.fn() } as never);

    const req = makeMockRequest({ method: 'GET', query: { resource: 'unknown' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
  });
});
