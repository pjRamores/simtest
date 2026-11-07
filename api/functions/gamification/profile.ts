/**
 * GET /api/gamification/profile
 *
 * Returns the authenticated user's gamification summary: level/XP/streak,
 * achievement counts (with pending-notification ids so the client can play
 * any celebration UI), the active weekly challenge, and the last 10 XP
 * transactions.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../src/auth.js';
import { getDb } from '../../src/db.js';
import { getExamSlug } from '../../src/examRequest.js';
import { ensureGamification, levelInfoFromBlock, streakInfoFromBlock } from '../../src/gamification.js';
import type { ActiveWeeklyChallenge, GamificationProfile, WeeklyChallengeDef, XpTransaction } from '@simtest/shared';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const user = await requireUser(req, res);
  if (!user) return;

  const slug = getExamSlug(req);
  const db = await getDb();
  const block = ensureGamification(user, slug);

  // Recent XP feed (scoped to this exam)
  const recentXp = (await db.collection('xp_transactions')
    .find({ userId: user._id, examSlug: slug })
    .sort({ createdAt: -1 })
    .limit(10)
    .toArray()) as unknown as XpTransaction[];

  // Total achievements count
  const totalAchievements = await db.collection('achievements_catalog').countDocuments({ isActive: true });

  // Active weekly challenge
  let weeklyChallenge: ActiveWeeklyChallenge | null = null;
  if (block.weeklyChallenge?.challengeId) {
    const def = (await db.collection('weekly_challenges_catalog').findOne({ id: block.weeklyChallenge.challengeId })) as
      (WeeklyChallengeDef & { _id: { toHexString(): string } }) | null;
    if (def) {
      const expiresAt = new Date(block.weeklyChallenge.expiresAt);
      weeklyChallenge = {
        challenge: {
          ...def,
          _id: def._id.toHexString(),
          createdAt: typeof def.createdAt === 'string' ? def.createdAt : new Date(def.createdAt).toISOString(),
          updatedAt: typeof def.updatedAt === 'string' ? def.updatedAt : new Date(def.updatedAt).toISOString(),
        },
        assignedAt: block.weeklyChallenge.assignedAt,
        expiresAt: block.weeklyChallenge.expiresAt,
        progress: block.weeklyChallenge.progress,
        target: block.weeklyChallenge.target,
        progressPct: block.weeklyChallenge.target > 0 ? Math.min(100, Math.round((block.weeklyChallenge.progress / block.weeklyChallenge.target) * 100)) : 0,
        completed: block.weeklyChallenge.completed,
        completedAt: block.weeklyChallenge.completedAt,
        rewardClaimed: block.weeklyChallenge.rewardClaimed,
        msUntilExpiry: Math.max(0, expiresAt.getTime() - Date.now()),
      };
    }
  }

  const profile: GamificationProfile = {
    level: levelInfoFromBlock(block),
    streak: streakInfoFromBlock(block),
    stats: block.stats,
    achievementsSummary: {
      unlocked: block.achievements.unlocked.length,
      total: totalAchievements,
      points: block.achievements.points,
      pendingNotification: block.achievements.pendingNotification,
    },
    weeklyChallenge,
    recentXp,
  };

  return res.status(200).json({ success: true, data: profile });
}
