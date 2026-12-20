import type { Db } from 'mongodb';
import { ObjectId } from 'mongodb';
import { getExam, getExamSubjectKeys, resolveExamScoring, type SubjectArea, type UserAnswer } from '@simtest/shared';
import { scoreSessionEntries, type ScoredSessionEntry, type SessionQuestionMeta, type SessionScoreEntry } from './examScoring.js';
import { getPlatformSettings } from './platformSettings.js';

/** A session question entry after scoring: flags resolved, correctness set. */
export interface FinalizedEntry {
  questionId: ObjectId;
  userAnswer: UserAnswer;
  timeSpent: number | null;
  flagged: boolean;
  type?: string;
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
  isCorrect: boolean;
  [key: string]: unknown;
}

export type FinalizeOutcome =
  | { outcome: 'missing' }
  | { outcome: 'already'; score: unknown }
  | { outcome: 'abandoned' }
  | { outcome: 'conflict' }
  | {
      outcome: 'completed';
      score: Awaited<ReturnType<typeof scoreSessionEntries>>['score'];
      updatedEntries: FinalizedEntry[];
      scoredEntries: ScoredSessionEntry[];
      byId: Map<string, SessionQuestionMeta>;
      flaggedIds: Set<string>;
      completedAt: Date;
    };

/**
 * Shared exam-completion pipeline: load (user-scoped) -> status guard ->
 * score via scoreSessionEntries -> atomic status flip. Only the first
 * concurrent caller flips the status; losers get already/conflict.
 * Side-effect free: gamification, achievements, and practice-deck enrollment
 * stay with the caller.
 */
export async function finalizeExamSession(args: {
  examDb: Db;
  coreDb: Db;
  sessionOid: ObjectId;
  userOid: ObjectId;
  slug: string;
  examSlug: string;
  flaggedIds?: Set<string>;
}): Promise<FinalizeOutcome> {
  const { examDb, coreDb, sessionOid, userOid, slug, examSlug, flaggedIds = new Set<string>() } = args;

  const session = await examDb.collection('exam_sessions').findOne({ _id: sessionOid, userId: userOid });
  if (!session) return { outcome: 'missing' };
  if (session.status === 'completed' && session.score) return { outcome: 'already', score: session.score };
  if (session.status === 'abandoned') return { outcome: 'abandoned' };

  const entries = (session.questions ?? []) as Array<{
    questionId: ObjectId;
    userAnswer: UserAnswer;
    timeSpent: number | null;
    flagged?: boolean;
    type?: string;
    correctAnswer?: string | null;
    correctAnswers?: string[];
    correctOrder?: string[];
    correctMatches?: Record<string, string>;
  }>;

  const questionIds = entries.map((e) => e.questionId);
  const questionDocs = await examDb.collection('questions')
    .find({ _id: { $in: questionIds } })
    .project({ subjectArea: 1, type: 1, correctAnswer: 1, correctAnswers: 1, correctOrder: 1, correctMatches: 1 })
    .toArray();

  const byId = new Map<string, SessionQuestionMeta>(questionDocs.map((q) => [
    q._id.toString(),
    {
      subjectArea: q.subjectArea as SubjectArea,
      type: q.type as string | undefined,
      correctAnswer: q.correctAnswer as string | null | undefined,
      correctAnswers: q.correctAnswers as string[] | undefined,
      correctOrder: q.correctOrder as string[] | undefined,
      correctMatches: q.correctMatches as Record<string, string> | undefined,
    },
  ]));

  const normalizedEntries: SessionScoreEntry[] = entries.map((entry) => ({
    questionId: entry.questionId.toString(),
    userAnswer: entry.userAnswer,
    timeSpent: entry.timeSpent,
    type: entry.type,
    correctAnswer: entry.correctAnswer,
    correctAnswers: entry.correctAnswers,
    correctOrder: entry.correctOrder,
    correctMatches: entry.correctMatches as SessionScoreEntry['correctMatches'],
  }));

  const db = coreDb;
  const platformSettings = await getPlatformSettings(db);
  const scoringExam = getExam(slug);
  const scoringConfig = resolveExamScoring({
    mapping: {
      default: platformSettings.scoring,
      byCategory: platformSettings.scoringByCategory,
      bySlug: platformSettings.scoringByExam,
    },
    slug: scoringExam?.slug,
    category: scoringExam?.category,
    examPassingPercentage: scoringExam?.examConfig.passingPercentage,
  });

  const { updatedEntries: scoredEntries, score } = scoreSessionEntries(
    normalizedEntries, byId, scoringConfig, getExamSubjectKeys(examSlug),
  );
  const scoredByQuestionId = new Map(scoredEntries.map((entry) => [entry.questionId, entry]));
  const updatedEntries = entries.map((entry) => {
    const scored = scoredByQuestionId.get(entry.questionId.toString());
    return {
      ...entry,
      isCorrect: scored?.isCorrect ?? false,
      flagged: flaggedIds.has(entry.questionId.toString()),
    };
  });

  const completedAt = new Date();
  const claimed = await examDb.collection('exam_sessions').updateOne(
    { _id: sessionOid, userId: userOid, status: { $ne: 'completed' } },
    { $set: { status: 'completed', completedAt, score, questions: updatedEntries } },
  );
  if (claimed.matchedCount === 0) {
    const latest = await examDb.collection('exam_sessions').findOne({ _id: sessionOid, userId: userOid });
    if (latest?.status === 'completed' && latest.score) return { outcome: 'already', score: latest.score };
    return { outcome: 'conflict' };
  }

  return { outcome: 'completed', score, updatedEntries, scoredEntries, byId, flaggedIds, completedAt };
}
