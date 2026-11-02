/**
 * Cron: assign-weekly-challenges
 * Schedule: Mondays 04:00 UTC (`0 4 * * 1`).
 *
 * For each active user:
 *   - if they have no weekly challenge, or their current one is expired or
 *     completed (whether or not the reward was claimed), assign a fresh one.
 *   - the new assignment expires 7 days after assignment.
 * Runs in bulk; idempotent within a minute.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import type { Db, Document, ObjectId, WithId } from 'mongodb';
import { requireCronAuth } from '../../src/cronAuth.js';
import { getDb } from '../../src/db.js';
import { gp } from '../../src/gamification.js';
import type { UserGamificationBlock, WeeklyChallengeDef } from '@simtest/shared';

function pickWeighted<T extends { weight?: number }>(items: T[]): T | null {
  if (items.length === 0) return null;
  const total = items.reduce((s, c) => s + (c.weight || 1), 0);
  let r = Math.random() * total;
  for (const c of items) {
    r -= c.weight || 1;
    if (r <= 0) return c;
  }
  return items[items.length - 1];
}

async function assignTo(db: Db, userId: ObjectId, slug: string, pool: WeeklyChallengeDef[], now: Date): Promise<boolean> {
  const chal = pickWeighted(pool);
  if (!chal) return false;
  const expiresAt = new Date(now.getTime() + 7 * 24 * 3_600_000);
  await db.collection('users').updateOne(
    { _id: userId },
    {
      $set: {
        [gp(slug, 'weeklyChallenge')]: {
          challengeId: chal.id,
          assignedAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          progress: 0,
          target: chal.target,
          completed: false,
          completedAt: null,
          rewardClaimed: false,
        },
      },
    },
  );
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireCronAuth(req, res)) return;
  const db = await getDb();
  const pool = (await db.collection('weekly_challenges_catalog').find({ isActive: true }).toArray()) as unknown as WeeklyChallengeDef[];
  if (pool.length === 0) {
    return res.status(200).json({ success: true, data: { assigned: 0, skipped: 0, reason: 'no active challenges' } });
  }

  const now = new Date();
  const nowMs = now.getTime();
  // Weekly challenges are now per-exam. Reassign for each exam a user is
  // active in whose current challenge is missing, expired, or completed.
  const users = (await db
    .collection('users')
    .find({ isActive: true, gamificationByExam: { $exists: true } }, { projection: { gamificationByExam: 1 } })
    .toArray()) as WithId<Document>[];

  let assigned = 0;
  let candidates = 0;
  for (const u of users) {
    const byExam = (u.gamificationByExam ?? {}) as Record<string, UserGamificationBlock>;
    for (const [slug, block] of Object.entries(byExam)) {
      const wc = block?.weeklyChallenge;
      const needs = !wc || wc.completed === true || (wc.expiresAt != null && new Date(wc.expiresAt).getTime() < nowMs);
      if (!needs) continue;
      candidates += 1;
      if (await assignTo(db, u._id, slug, pool, now)) assigned += 1;
    }
  }

  return res.status(200).json({
    success: true,
    data: { assigned, candidates, poolSize: pool.length },
  });
}
