/**
 * Cron: streak-warnings
 * Schedule: 19:00 UTC daily (`0 19 * * *`).
 *
 * Sends a "your streak is about to break!" push to users with an active
 * streak (current > 0) who haven't logged study activity today. Honours
 * `preferences.streak_alert`.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { ObjectId } from 'mongodb';
import { requireCronAuth } from '../../src/cronAuth.js';
import { getDb } from '../../src/db.js';
import { sendPushTo } from '../../src/push.js';
import type { UserGamificationBlock } from '@simtest/shared';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireCronAuth(req, res)) return;

  const db = await getDb();
  const todayUtc = new Date().toISOString().slice(0, 10);

  // Streaks are per-exam. A user is "at risk" if any exam has a live streak
  // (current > 0) whose last active date is before today. Because the map is
  // keyed by exam slug, we filter in memory rather than via a dynamic query.
  const candidates = (await db
    .collection('users')
    .find({ isActive: { $ne: false }, gamificationByExam: { $exists: true } })
    .project({ _id: 1, gamificationByExam: 1 })
    .toArray()) as Array<{ _id: ObjectId; gamificationByExam?: Record<string, UserGamificationBlock> }>;

  const streakByUser = new Map<string, number>();
  for (const u of candidates) {
    let best = 0;
    for (const block of Object.values(u.gamificationByExam ?? {})) {
      const current = block?.streak?.current ?? 0;
      const last = block?.streak?.lastActiveDate ?? null;
      if (current > 0 && (last == null || last < todayUtc)) {
        if (current > best) best = current;
      }
    }
    if (best > 0) streakByUser.set(u._id.toString(), best);
  }

  const atRiskUsers = candidates.filter((u) => streakByUser.has(u._id.toString()));

  if (atRiskUsers.length === 0) {
    return res.status(200).json({
      success: true,
      data: { candidates: 0, attempted: 0, delivered: 0 },
    });
  }

  const subs = (await db
    .collection('push_subscriptions')
    .find({
      userId: { $in: atRiskUsers.map((u) => u._id) },
      'preferences.streak_alert': true,
    })
    .toArray()) as unknown as Array<{
      _id: ObjectId;
      userId: ObjectId;
      endpoint: string;
      keys: { p256dh: string; auth: string };
    }>;

  const results = await Promise.all(
    subs.map((s) => {
      const streak = streakByUser.get(s.userId.toString()) ?? 0;
      return sendPushTo(db, s, {
        title: `Your ${streak}-day streak is on the line!`,
        body: 'A quick session today keeps your streak alive.',
        type: 'streak_alert',
        url: '/practice',
        data: { streak },
      });
    }),
  );

  return res.status(200).json({
    success: true,
    data: {
      candidates: atRiskUsers.length,
      attempted: results.length,
      delivered: results.filter((r: any) => r.ok).length,
      pruned: results.filter((r: any) => r.pruned).length,
    },
  });
}
