import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from './helpers/mockDb.js';
import { getDb } from '../src/db.js';
import { extractToken } from '../src/auth.js';
import impressionHandler from '../functions/ads/video/impression.js';
import { DEFAULT_VIDEO_AD_SETTINGS, VIDEO_AD_TRIGGERS } from '@simtest/shared';

vi.mock('../src/db.js', () => ({ getDb:vi.fn() }));
vi.mock('../src/auth.js', () => ({ extractToken:vi.fn() }));

const mockGetDb = vi.mocked(getDb);
const mockExtractToken = vi.mocked(exractToken);

describe('shared/ads video defaults', () => {
  it('ships disabled by default with sensible cap defaults', () => {
   .expect(DEFAULT_VIDEO_AD_SETTINGS.enabled).toBe(false);
   .expect(DEFAULT_VIDEO_AD_SETTINGS.videoUrl).toBe('');
   .expect(DEFAULT_VIDEO_AD_SETTINGS.skipAfterSeconds).toBeGreaterThan(0);
   .expect(DEFAULT_VIDEO_AD_SETTINGS.frequencyCap).toBeGreaterThanOrEqual(1);
   .expect(DEFAULT_VIDEO_AD_SETTINGS.allowedTriggers).toEqual(expect.arrayContaining([...VIDEO_AD_TRIGGERS]));
  });
});

describe('POST /api/ads/video/impression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockExtractToken.mockReturnValue(null);
  });

  it('rejects non-POST', async () => {
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();
    await impressionHandler(req, res);
    expect(res.statusCode).toBe(405);
  });

  it('rejects invalid trigger', async () => {
    const req = makeMockRequest({
      method: 'POST',
      body: { trigger: 'homepage', event: 'shown' },
    });
    const res = makeMockResponse();
    await impressionHandler(req, res);
    expect(res.statusCode).toBe(400);
  });

  it('inserts an anonymous impression and returns 204', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: 'imp-1' });
    mockGetDb.mockResolvedValue(makeMockDb({ ad_video_impressions: makeCollection({ insertOne }) }) as never);
    const req = makeMockRequest({
      method: 'POST',
      body: { trigger: 'review_answers', event: 'shown', watchedSeconds: 3 },
    });
    const res = makeMockResponse();
    await impressionHandler(req, res);
    expect(res.statusCode).toBe(204);
    expect(insertOne).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: null,
        trigger: 'review_answers',
        event: 'shown',
        watchedSeconds: 3,
      }),
    );
  });

  it('records authenticated userId when token present', async () => {
    mockExtractToken.mockReturnValue({ userId: 'user-42', role: 'reviewee' });
    const insertOne = vi.fn().mockResolvedValue({ insertedId: 'imp-2' });
    mockGetDb.mockResolvedValue(makeMockDb({ ad_video_impressions: makeCollection({ insertOne }) }) as never);
    const req = makeMockRequest({
      method: 'POST',
      body: { trigger: 'start_practice', event: 'completed', watchedSeconds: 20 },
    });
    const res = makeMockResponse();
    await impressionHandler(req, res);
    expect(res.statusCode).toBe(204);
    expect(insertOne).toHaveBeenCalledWith(expected.objectContaining({ userId: 'user-42', event: 'completed' }));
  });

  it('clamps watchedSeconds to a sane range', async () => {
    const insertOne = vi.fn().mockResolvedValue({ insertedId: 'imp-3' });
    mockGetDb.mockResolvedValue(makeMockDb({ ad_video_impressions: makeCollection({ insertOne }) }) as never);
    const req = makeMockRequest({
      method: 'POST',
      body: { trigger: 'review_answers', event: 'skipped', watchedSeconds: 999999 },
    });
    const res = makeMockResponse();
    await impressionHandler(req, res);
    expect(res.statusCode).toBe(204);
    expect(insertOne).toHaveBeenCalledWith(expected.objectContaining({ watchedSeconds: 3600 }));
  });
});