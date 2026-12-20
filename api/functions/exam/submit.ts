import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ObjectId } from 'mongodb';
import { requireSessionAccess } from '../../src/examHelpers.js';
import { type SubjectArea, XP_REWARDS } from '@simtest/shared';
import { finalizeExamSession } from '../../src/finalizeExamSession.js';
import { getExamSlug } from '../../src/examRequest.js';
import type { RewardContext } from '../../src/gamification.js';
import { applyRewards, bumpStats, ensureGamification, updateDailyStreak } from '../../src/gamification.js';
import { bumpScoreThresholdCounters } from '../../src/achievements.js';
import { updateWeeklyChallengeProgress } from '../../src/weeklyChallenge.js';
import { addCardsForQuestions } from '../../src/practice.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const ctx = await requireSessionAccess(req, res);
  if (!ctx) return;
  const { examDb, coreDb, sessionOid, userOid } = ctx;
  // Content (sessions, questions, practice cards) lives in the per-exam DB;
  // users / gamification / settings live in the core DB.
  const db = coreDb;
  const slug = getExamSlug(req);

  const flaggedQuestionIds = Array.isArray(req.body?.flaggedQuestionIds)
    ? (req.body.flaggedQuestionIds as unknown[]).filter((id): id is string => typeof id === 'string' && ObjectId.isValid(id))
    : [];
  const flaggedSet = new Set(flaggedQuestionIds);

  // Shared scoring + atomic completion pipeline (load, guard, score, flip).
  const finalized = await finalizeExamSession({
    examDb,
    coreDb,
    sessionOid,
    userOid,
    slug,
    examSlug: getExamSlug(req),
    flaggedIds: flaggedSet,
  });
  if (finalized.outcome === 'missing') {
    return res.status(404).json({ success: false, error: 'Session not found' });
  }
  if (finalized.outcome === 'already') {
    return res.status(200).json({
      success: true,
      data: { sessionId: sessionOid.toString(), score: finalized.score, alreadyScored: true },
    });
  }
  if (finalized.outcome === 'abandoned') {
    return res.status(400).json({ success: false, error: 'Session was abandoned' });
  }
  if (finalized.outcome === 'conflict') {
    return res.status(409).json({ success: false, error: 'Session was already finalized' });
  }
  const { score, updatedEntries, scoredEntries, byId, completedAt } = finalized;

  // — Gamification: streak + XP + achievements —
  // 1) Look up the user to know if this is their first exam (for the bonus).
  const userDoc = await db.collection('users').findOne({ _id: userOid });
  const canApplyGamification = Boolean(userDoc);
  const wasFirstExam = !userDoc?.gamificationByExam?.[slug]?.stats?.examsCompleted;
  if (userDoc) ensureGamification(userDoc, slug);

  let gamification: Awaited<ReturnType<typeof applyRewards>> | null = null;
  let streakInfo: Awaited<ReturnType<typeof updateDailyStreak>>['info'] | null = null;
  let weeklyChallengeProgress: Awaited<ReturnType<typeof updateWeeklyChallengeProgress>> = null;
  if (canApplyGamification) {
    // Gamification should never block core exam submission.
    try {
      // 2) Update daily-activity streak (idempotent within a UTC day).
      const streak = await updateDailyStreak(db, userOid, slug);
      streakInfo = streak.info;

      // 3) Bump stats (examsCompleted, perfectScores, questions answered/correct).
      await bumpStats(db, userOid, slug, {
        examsCompleted: 1,
        perfectScores: score.percentage >= 100 ? 1 : 0,
        questionsAnswered: score.total,
        correctAnswers: score.correct,
      });

      // 4) Bump score-threshold counters before achievement evaluation.
      const thresholds: number[] = [];
      if (score.percentage >= 80) thresholds.push(80);
      if (score.percentage >= 90) thresholds.push(90);
      await bumpScoreThresholdCounters(db, userOid, slug, thresholds);

      // 5) Build the stacked reward list and apply with multiplier.
      const rewards: RewardContext[] = [
        { reason: 'exam_completed', baseAmount: XP_REWARDS.EXAM_COMPLETED },
        {
          reason: 'exam_correct_bonus',
          baseAmount: score.correct * XP_REWARDS.PER_CORRECT,
          description: `${score.correct} correct answers`,
        },
      ];
      if (wasFirstExam) {
        rewards.push({ reason: 'first_exam', baseAmount: XP_REWARDS.FIRST_EXAM, skipMultiplier: true });
      }
      if (score.percentage >= 100) {
        rewards.push({ reason: 'exam_perfect', baseAmount: XP_REWARDS.PERFECT_SCORE });
      } else if (score.percentage >= 90) {
        rewards.push({ reason: 'exam_score_90', baseAmount: XP_REWARDS.SCORE_ABOVE_90 });
      } else if (score.percentage >= 80) {
        rewards.push({ reason: 'exam_score_80', baseAmount: XP_REWARDS.SCORE_ABOVE_80 });
      }
      for (const [subj, stat] of Object.entries(score.bySubject)) {
        if ((stat.total ?? 0) > 0 && (stat.percentage ?? 0) >= 100) {
          rewards.push({
            reason: 'exam_perfect_subject',
            baseAmount: XP_REWARDS.PERFECT_SUBJECT,
            description: `Perfect ${subj}`,
            metadata: { subject: subj },
          });
        }
      }

      gamification = await applyRewards(db, userOid, slug, rewards, examDb);

      // 6) Weekly-challenge progress (best-effort; never fails the exam submit).
      try {
        weeklyChallengeProgress = await updateWeeklyChallengeProgress(db, userOid, slug, {
          examsCompleted: 1,
          questionsCorrect: score.correct,
          perfectScores: score.percentage >= 100 ? 1 : 0,
          scoreAchieved: score.percentage,
        });
      } catch (err) {
        if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
          // eslint-disable-next-line no-console
          console.error('[exam/submit] weekly challenge update failed', err);
        }
      }
    } catch (err) {
      if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
        // eslint-disable-next-line no-console
        console.error('[exam/submit] gamification update failed', err);
      }
    }
  }
  // 7) Phase 13: auto-enroll incorrect questions into the practice deck.
  let practiceCardsAdded = 0;
  try {
    const flaggedEntries = updatedEntries
      .filter((entry) => entry.flagged)
      .map((e) => {
        const meta = byId.get(e.questionId.toString());
        return meta ? { questionId: e.questionId, subjectArea: meta.subjectArea } : null;
      })
      .filter((x): x is { questionId: ObjectId; subjectArea: SubjectArea } => x !== null);

    if (flaggedEntries.length > 0) {
      const { created } = await addCardsForQuestions(examDb, userOid, flaggedEntries, 'manual');
      practiceCardsAdded += created;
    }

    const incorrectEntries = scoredEntries
      .filter((entry) => entry.isCorrect === false && !flaggedSet.has(entry.questionId))
      .map((entry) => {
        const meta = byId.get(entry.questionId);
        return meta ? { questionId: new ObjectId(entry.questionId), subjectArea: meta.subjectArea } : null;
      })
      .filter((x): x is { questionId: ObjectId; subjectArea: SubjectArea } => x !== null);
    if (incorrectEntries.length > 0) {
      const { created } = await addCardsForQuestions(examDb, userOid, incorrectEntries, 'exam_incorrect');
      practiceCardsAdded += created;
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
      // eslint-disable-next-line no-console
      console.error('[exam/submit] practice deck enrollment failed', err);
    }
  }

  return res.status(200).json({
    success: true,
    data: {
      sessionId: sessionOid.toString(),
      score,
      completedAt: completedAt.toISOString(),
      practiceCardsAdded,
      gamification: {
        ...(gamification ?? {
          xp: { gained: 0, total: 0 },
          level: null,
          multiplier: 1,
          appliedRewards: [],
          skippedRewards: [],
          unlocked: { achievements: [], badges: [] },
        }),
        streakUpdated: streakInfo,
        weeklyChallengeProgress,
      },
    },
  });
}
