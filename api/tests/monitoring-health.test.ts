import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { getDb } from '../src/db.js';
import { healthCheckRunner, summarizeHealth } from '../src/monitoring/health.js';
import handler from '../functions/monitoring/health.js';

vi.mock('../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../src/monitoring/health.js', () => ({
    summarizeHealth: vi.fn(),
    healthCheckRunner: {
        getChecks: vi.fn(),
    },
}));

const mockGetDb = vi.mocked(getDb);
const mockSummarizeHealth = vi.mocked(summarizeHealth);
const mockGetChecks = vi.mocked(healthCheckRunner.getChecks);

describe('monitoring health endpoint', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns basic health response for default mode', async () => {
    mockSummarizeHealth.mockResolvedValue({ overall: 'healthy', checks: {} });

    const req = makeMockRequest({ method: 'GET', query: {} });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { success: boolean; data: { ok: boolean; status: string } };
    expect(body.success).toBe(true);
    expect(body.data.ok).toBe(true);
    expect(body.data.status).toBe('healthy');
  });

  it('returns 503 for detailed mode when overall unhealthy', async () => {
    const db = { collection: vi.fn() };
    mockGetDb.mockResolvedValue(db as never);
    mockSummarizeHealth.mockResolvedValue({ overall: 'unhealthy', checks: { a: 'unhealthy' } });
    mockGetChecks.mockResolvedValue([
      {
        checkId: 'mongodb_connection',
        name: 'MongoDB Atlas Connection',
        currentStatus: 'unhealthy',
        history: [],
      },
    ] as never);

    const req = makeMockRequest({ method: 'GET', query: { mode: 'detailed' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(503);
    const body = res.body as { success: boolean; data: { overall: string; checks: unknown[] } };
    expect(body.success).toBe(true);
    expect(body.data.overall).toBe('unhealthy');
    expect(Array.isArray(body.data.checks)).toBe(true);
  });

  it('rejects non-GET methods', async () => {
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
  });
});
