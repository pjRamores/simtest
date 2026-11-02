import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from './helpers/mockDb.js';
import { getDb } from '../src/db.js';
import adsConfigHandler from '../functions/ads/config.js';
import { getAdsSettings } from '../src/ads.js';
import { DEFAULT_ADS_SETTINGS } from '@simtest/shared';

vi.mock('../src/db.js', () => ({ getDb: vi.fn() }));

const mockGetDb = vi.mocked(getDb);

function settingsDb(adsOverride?: unknown) {
  const platformSettings = makeCollection({
    findOne: vi.fn().mockResolvedValue(adsOverride === undefined ? null : { _id: 'global', ads: adsOverride }),
  });
  return makeMockDb({ platform_settings: platformSettings });
}

describe('getAdsSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.ADSENSE_PUBLISHER_ID;
  });

  it('returns disabled defaults when nothing configured', async () => {
    const result = await getAdsSettings(settingsDb() as never);
    expect(result.enabled).toBe(false);
    expect(result.publisherId).toBe('');
    expect(result.requireConsent).toBe(true);
    expect(result.premiumExempt).toBe(true);
  });

  it('uses ADSENSE_PUBLISHER_ID env as fallback when settings has none', async () => {
    process.env.ADSENSE_PUBLISHER_ID = 'ca-pub-999999999999999';
    const result = await getAdsSettings(settingsDb() as never);
    expect(result.publisherId).toBe('ca-pub-999999999999999');
  });

  it('admin-stored publisherId beats the env fallback', async () => {
    process.env.ADSENSE_PUBLISHER_ID = 'ca-pub-999999999999999';
    const result = await getAdsSettings(settingsDb({ publisherId: 'ca-pub-11111111111111111', enabled: true }) as never);
    expect(result.publisherId).toBe('ca-pub-11111111111111111');
    expect(result.enabled).toBe(true);
  });

  it('merges stored slots over defaults', async () => {
    const result = await getAdsSettings(
      settingsDb({
        enabled: true,
        slots: { landing_in_content: { slot: '123456', format: 'auto' } },
      }) as never,
    );
    expect(result.slots.landing_in_content?.slot).toBe('123456');
  });
});

describe('GET /api/ads/config', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.ADSENSE_PUBLISHER_ID;
  });

  it('rejects non-GET', async () => {
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();
    await adsConfigHandler(req, res);
    expect(res.statusCode).toBe(405);
  });

  it('returns the resolved public config with caching headers', async () => {
    mockGetDb.mockResolvedValue(settingsDb() as never);
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();
    await adsConfigHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', expect.stringMatching(/max-age=/));
    expect(res.body).toMatchObject({
      enabled: DEFAULT_ADS_SETTINGS.enabled,
      requireConsent: DEFAULT_ADS_SETTINGS.requireConsent,
    });
  });

  it('propagates env publisher id when no admin override', async () => {
    process.env.ADSENSE_PUBLISHER_ID = 'ca-pub-1234567890123456';
    mockGetDb.mockResolvedValue(settingsDb() as never);
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();
    await adsConfigHandler(req, res);
    expect((res.body as { publisherId: string }).publisherId).toBe('ca-pub-1234567890123456');
  });
});
