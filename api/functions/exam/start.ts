import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { getDb } from '../../src/db.js';
import { extractToken } from '../../src/auth.js';
import { randomizeQuestionForSession, shuffle } from '../../src/examHelpers.js';
import {
  DIFFICULTIES,
  getExamSubjectKeys,
  type MatchPrompt,
  type QuestionChoice,
  type QuestionType,
  type SessionConfig,
  type SessionQuestionEntry,
  SUBJECT_AREAS,
  type SubjectArea,
} from '@simtest/shared';
import { pickQuestionSetForUser, type QuestionSetConfigDoc, registerQuestionSetAssignment } from '../../src/examSets.js';
import { getExamDbForRequest, getExamSlug } from '../../src/examRequest.js';
import { claimFeatureUsage, LimitReachedError, PaywallError, requireFeature } from '../../src/subscription.js';

type ExamDifficulty = 'easy' | 'medium' | 'hard' | 'very_hard';
const EXAM_DIFFICULTIES: readonly ExamDifficulty[] = Array.from(new Set<ExamDifficulty>([...(DIFFICULTIES as readonly ExamDifficulty[]), 'very_hard']));

type QuestionSamplingDoc = {
  _id: ObjectId;
  subjectArea: SubjectArea;
  version?: number;
  passageId?: ObjectId | null;
  createdAt?: Date;
  type?: QuestionType;
  choices?: QuestionChoice[];
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
  matchPrompts?: MatchPrompt[];
};

function normalizeExamConfigFromSet(setConfig: QuestionSetConfigDoc, subjectKeys: readonly string[]) {
  const distribution: Record<SubjectArea, number> = {} as Record<SubjectArea, number>;
  const subjectTimeLimits: Record<SubjectArea, number> = {} as Record<SubjectArea, number>;
  let totalQuestions = 0;
  let totalTimeLimit = 0;

  for (const subject of subjectKeys) {
    const cfg = setConfig.distribution?.[subject] ?? { questions: 0, timeLimit: 0 };
    const questions = Number(cfg.questions ?? 0);
    const timeLimitForSubject = Number(cfg.timeLimit ?? 0);
    const normalizedTimeLimit = Math.max(0, Number.isFinite(timeLimitForSubject) ? Math.floor(timeLimitForSubject) : 0);

    distribution[subject] = Math.max(0, Number.isFinite(questions) ? Math.floor(questions) : 0);
    subjectTimeLimits[subject] = normalizedTimeLimit;
    totalQuestions += distribution[subject];
    totalTimeLimit += normalizedTimeLimit;
  }

  return { distribution, subjectTimeLimits, totalQuestions, totalTimeLimit };
}

function compareQuestionOrder(a: QuestionSamplingDoc, b: QuestionSamplingDoc): number {
  const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (aTime !== bTime) return aTime - bTime;
  return a._id.toString().localeCompare(b._id.toString());
}
function buildOrderedQuestionMeta(
  allQuestions: QuestionSamplingDoc[],
  subjectOrder: readonly SubjectArea[] = SUBJECT_AREAS,
): { _id: ObjectId; subjectArea: SubjectArea; version?: number }[] {
  const subjectBuckets = new Map<SubjectArea, QuestionSamplingDoc[]>();

  for (const q of allQuestions) {
    const bucket = subjectBuckets.get(q.subjectArea) ?? [];
    bucket.push(q);
    subjectBuckets.set(q.subjectArea, bucket);
  }

  const ordered: { _id: ObjectId; subjectArea: SubjectArea; version?: number }[] = [];
  const orderedSubjects: SubjectArea[] = [...subjectOrder];
  for (const subject of subjectBuckets.keys()) {
    if (!orderedSubjects.includes(subject)) {
      orderedSubjects.push(subject);
    }
  }

  for (const subject of orderedSubjects) {
    const subjectQuestions = subjectBuckets.get(subject) ?? [];
    if (subjectQuestions.length === 0) continue;

    const passageBuckets = new Map<string, QuestionSamplingDoc[]>();
    const standaloneQuestions: QuestionSamplingDoc[] = [];

    for (const q of subjectQuestions) {
      const passageKey = q.passageId ? q.passageId.toString() : null;
      if (!passageKey) {
        standaloneQuestions.push(q);
        continue;
      }
      const group = passageBuckets.get(passageKey) ?? [];
      group.push(q);
      passageBuckets.set(passageKey, group);
    }

    const units: QuestionSamplingDoc[][] = [];
    for (const group of passageBuckets.values()) {
      group.sort(compareQuestionOrder);
      units.push(group);
    }

    for (const q of standaloneQuestions) {
      units.push([q]);
    }

    shuffle(units);
    for (const unit of units) {
      for (const q of unit) {
        ordered.push({ _id: q._id, subjectArea: q.subjectArea, version: q.version });
      }
    }
  }

  return ordered;
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const payload = extractToken(req);
  if (!payload) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  const coreDb = await getDb();
  const examDb = await getExamDbForRequest(req);
  if (!ObjectId.isValid(payload.userId)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  const userOid = new ObjectId(payload.userId);

  const questionSet = await pickQuestionSetForUser(examDb, userOid);
  const examSubjectKeys = getExamSubjectKeys(getExamSlug(req));
  const { distribution, subjectTimeLimits, totalQuestions, totalTimeLimit } = normalizeExamConfigFromSet(questionSet, examSubjectKeys);

  if (totalQuestions <= 0 || totalTimeLimit <= 0) {
    return res.status(400).json({
      success: false,
      error: `Question set '${questionSet.setId}' has invalid configuration.`,
    });
  }

  const difficultyMix: Record<ExamDifficulty, number> = {
    easy: Number(questionSet.difficultyMix.easy ?? 0),
    medium: Number(questionSet.difficultyMix.medium ?? 0),
    hard: Number(questionSet.difficultyMix.hard ?? 0),
    very_hard: Number(questionSet.difficultyMix.very_hard ?? 0),
  };

  const config: SessionConfig & { setId: string } = {
    setId: questionSet.setId,
    totalQuestions,
    distribution,
    subjectTimeLimits,
    difficultyMix,
    timeLimit: totalTimeLimit,
  };

  // One active mock exam at a time: require resume of existing in-progress session.
  const existingInProgress = await examDb.collection('exam_sessions').findOne({ userId: userOid, status: 'in_progress' }, { projection: { _id: 1 } });
  if (existingInProgress?._id) {
    return res.status(409).json({
      success: false,
      error: 'You already have an in-progress mock exam. Resume it before starting a new one.',
      sessionId: existingInProgress._id.toString(),
    });
  }

  const userExists = await coreDb.collection('users').findOne({ _id: userOid }, { projection: { _id: 1 } });

  if (userExists) {
    try {
      await requireFeature(coreDb, userOid, 'mock_exam_access');
    } catch (err) {
      if (err instanceof PaywallError) {
        return res.status(403).json({
          success: false,
          error: 'This feature requires Premium.',
          featureId: err.featureId,
          upgradeUrl: '/pricing',
        });
      }
      if (err instanceof LimitReachedError) {
        const periodPhrase = err.period === 'daily' ? 'today' : err.period === 'weekly' ? 'this week' : err.period === 'monthly' ? 'this month' : 'in total';
        return res.status(429).json({
          success: false,
          error: `You've used ${err.used} of ${err.limit} mock exams ${periodPhrase}. Upgrade to Premium for unlimited access.`,
          featureId: err.featureId,
          used: err.used,
          limit: err.limit,
          period: err.period,
          upgradeUrl: '/pricing',
        });
      }
      return res.status(403).json({ success: false, error: (err as Error).message });
    }
  }
  // Include all published questions from the assigned set.
  const sampledQuestionDocs = await examDb
    .collection('questions')
    .find({
      setId: questionSet.setId,
      isDeleted: { $ne: true },
      publicationStatus: 'published',
    })
    .project<QuestionSamplingDoc>({
      _id: 1,
      subjectArea: 1,
      version: 1,
      passageId: 1,
      createdAt: 1,
      type: 1,
      choices: 1,
      correctAnswer: 1,
      correctAnswers: 1,
      correctOrder: 1,
      correctMatches: 1,
      matchPrompts: 1,
    })
    .toArray();

  const sampledMeta = buildOrderedQuestionMeta(sampledQuestionDocs, getExamSubjectKeys(getExamSlug(req)));

  // Keep config aligned with the actual session question count.
  config.totalQuestions = sampledMeta.length;

  if (sampledMeta.length === 0) {
    return res.status(503).json({
      success: false,
      error: `No eligible questions found for set '${questionSet.setId}'. Assign questions to this set or activate a set with published questions.`,
    });
  }

  const randomizedById = new Map(
    sampledQuestionDocs
    .map((doc) => {
      const randomized = randomizeQuestionForSession({
        type: doc.type,
        choices: (doc.choices ?? []) as QuestionChoice[],
        correctAnswer: doc.correctAnswer ?? null,
        correctAnswers: doc.correctAnswers,
        correctOrder: doc.correctOrder,
        correctMatches: doc.correctMatches,
        matchPrompts: doc.matchPrompts,
      });
      if (randomized.choices.length === 0) return null;
      return [doc._id.toString(), randomized] as const;
    })
    .filter((entry): entry is readonly [string, ReturnType<typeof randomizeQuestionForSession>] => Boolean(entry)),
  );

  const sessionQuestions: SessionQuestionEntry[] = sampledMeta.map((q, idx) => ({
    questionId: q._id.toString(),
    questionVersion: Math.max(1, Number(q.version ?? 1)),
    orderIndex: idx,
    userAnswer: null,
    isCorrect: null,
    answeredAt: null,
    timeSpent: null,
  }));

  const now = new Date();
  const sessionDoc = {
    userId: userOid,
    setId: questionSet.setId,
    status: 'in_progress' as const,
    config,
    questions: sampledMeta.map((q, idx) => ({
      ...(randomizedById.get(q._id.toString()) ?? {}),
      questionId: q._id,
      questionVersion: Math.max(1, Number(q.version ?? 1)),
      orderIndex: idx,
      userAnswer: null as string | null,
      isCorrect: null as boolean | null,
      answeredAt: null as Date | null,
      timeSpent: null as number | null,
    })),
    score: null,
    timerState: {
      totalPausedMs: 0,
      pausedAt: null as Date | null,
    },
    startedAt: now,
    completedAt: null as Date | null,
    createdAt: now,
  };

  let insertedId;
  try {
    const result = await examDb.collection('exam_sessions').insertOne(sessionDoc);
    insertedId = result.insertedId;
  } catch (err: any) {
    if (err?.code === 11000) {
      // Lost the race: another concurrent start created the in-progress session.
      const existing = await examDb.collection('exam_sessions').findOne({ userId: userOid, status: 'in_progress' }, { projection: { _id: 1 } });
      return res.status(409).json({
        success: false,
        error: 'You already have an in-progress mock exam. Resume it before starting a new one.',
        sessionId: existing?._id?.toString(),
      });
    }
    throw err;
  }
  if (userExists) {
    try {
      // Atomic re-check: concurrent starters beyond the limit lose here.
      await claimFeatureUsage(coreDb, userOid, 'mock_exam_access');
    } catch (err) {
      // Release the session we just created so the user is not stuck with an unmetered session.
      await examDb.collection('exam_sessions').deleteOne({ _id: insertedId, userId: userOid, status: 'in_progress' }).catch(() => undefined);
      if (err instanceof LimitReachedError) {
        return res.status(429).json({
          success: false,
          error: `You've used ${err.used} of ${err.limit} mock exams this month. Upgrade to Premium for unlimited access.`,
          featureId: err.featureId,
          used: err.used,
          limit: err.limit,
          period: err.period,
          upgradeUrl: '/pricing',
        });
      }
      if (err instanceof PaywallError) {
        return res.status(403).json({
          success: false,
          error: 'This feature requires Premium.',
          featureId: err.featureId,
          upgradeUrl: '/pricing',
        });
      }
      throw err;
    }
  }
  await registerQuestionSetAssignment(examDb, userOid, questionSet.setId, insertedId);
  return res.status(201).json({
    success: true,
    data: {
      sessionId: insertedId.toString(),
      setId: questionSet.setId,
      totalQuestions: sessionQuestions.length,
      timeLimit: config.timeLimit,
      startedAt: now.toISOString(),
    },
  });
}
