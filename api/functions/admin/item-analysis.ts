import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import {
  DIFFICULTIES,
  type Difficulty,
  type ItemAnalysisPeriod,
  type ItemAnalysisResponse,
  type ItemAnalysisRow,
  type ItemAnalysisWarningCode,
  type QuestionChoice,
  type QuestionType,
  type UserAnswer,
} from '@simtest/shared';
import { requireAdmin } from '../../src/auth.js';
import { getExamDbForRequest } from '../../src/examRequest.js';
import { calculateItemMetrics, ITEM_ANALYSIS_THRESHOLDS, type ItemResponseObservation } from '../../src/psychometrics.js';

const PERIOD_DAYS: Record<ItemAnalysisPeriod, number> = {
  week: 7,
  month: 30,
  year: 365,
  all: 0,
};

const WARNING_CODES = new Set<ItemAnalysisWarningCode>([
  'insufficient_sample',
  'too_hard',
  'too_easy',
  'negative_discrimination',
  'poor_discrimination',
  'high_omission',
  'ineffective_distractor',
]);

interface StoredSessionQuestion {
  questionId: ObjectId;
  questionVersion?: number;
  userAnswer: UserAnswer;
  isCorrect: boolean | null;
  timeSpent: number | null;
  type?: QuestionType;
  choices?: QuestionChoice[];
  correctAnswer?: string | null;
}

interface StoredSession {
  score?: { correct?: number; total?: number };
  questions?: StoredSessionQuestion[];
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const parsed = parseQuery(req);
  if (!parsed.ok) return res.status(400).json({ success: false, error: parsed.error });

  const { period, page, limit, setId, subjectArea, difficulty, warning } = parsed.value;
  const days = PERIOD_DAYS[period];
  const sessionFilter: Record<string, unknown> = { status: 'completed' };
  if (days > 0) {
    sessionFilter.completedAt = { $gte: new Date(Date.now() - days * 86_400_000) };
  }

  const db = await getExamDbForRequest(req);
  const sessions = (await db.collection('exam_sessions').find(sessionFilter).project({ score: 1, questions: 1 }).toArray()) as unknown as StoredSession[];

  const versionedEntries = sessions.flatMap((session) =>
    (session.questions ?? []).filter((entry) => Number.isInteger(entry.questionVersion) && Number(entry.questionVersion) > 0).map((entry) => ({ session, entry })),
  );
  const questionIds = [...new Set(versionedEntries.map(({ entry }) => entry.questionId.toString()))].filter(ObjectId.isValid).map((id) => new ObjectId(id));

  const questionFilter: Record<string, unknown> = { _id: { $in: questionIds }, isDeleted: { $ne: true } };
  if (setId) questionFilter.setId = ObjectId.isValid(setId) ? { $in: [setId, new ObjectId(setId)] } : setId;
  if (subjectArea) questionFilter.subjectArea = subjectArea;
  if (difficulty) questionFilter.difficulty = difficulty;

  const questions =
    questionIds.length === 0
      ? []
      : await db.collection('questions').find(questionFilter).project({ setId: 1, subjectArea: 1, subtopic: 1, difficulty: 1, type: 1, questionText: 1, version: 1 }).toArray();
  const questionById = new Map(questions.map((question) => [question._id.toString(), question]));
  const cohorts = new Map<string, ItemResponseObservation[]>();

  for (const { session, entry } of versionedEntries) {
    const questionId = entry.questionId.toString();
    if (!questionById.has(questionId)) continue;
    const sessionCorrect = Number(session.score?.correct);
    const sessionTotal = Number(session.score?.total);
    if (!Number.isFinite(sessionCorrect) || !Number.isFinite(sessionTotal)) continue;
    const key = `${questionId}:${entry.questionVersion}`;
    const observations = cohorts.get(key) ?? [];
    observations.push({
      isCorrect: entry.isCorrect === true,
      userAnswer: entry.userAnswer ?? null,
      timeSpent: entry.timeSpent ?? null,
      sessionCorrect,
      sessionTotal,
      type: entry.type ?? questionById.get(questionId)?.type ?? 'multiple_choice',
      choices: entry.choices,
      correctAnswer: entry.correctAnswer,
    });
    cohorts.set(key, observations);
  }

  const allItems: ItemAnalysisRow[] = [];
  for (const [key, observations] of cohorts) {
    const separator = key.lastIndexOf(':');
    const questionId = key.slice(0, separator);
    const questionVersion = Number(key.slice(separator + 1));
    const question = questionById.get(questionId);
    if (!question) continue;
    const metrics = calculateItemMetrics(observations);
    const currentVersion = Math.max(1, Number(question.version ?? 1));
    allItems.push({
      questionId,
      questionVersion,
      currentVersion,
      isCurrentVersion: questionVersion === currentVersion,
      preview: String(question.questionText ?? '').slice(0, 140),
      setId: question.setId?.toString() ?? (question.setId ? String(question.setId) : null),
      subjectArea: String(question.subjectArea ?? ''),
      subtopic: String(question.subtopic ?? ''),
      difficulty: question.difficulty as Difficulty,
      type: question.type as QuestionType,
      ...metrics,
    });
  }
  allItems.sort((left, right) => right.exposures - left.exposures || left.preview.localeCompare(right.preview));
  const warningCounts: ItemAnalysisResponse['summary']['warningCounts'] = {};
  for (const item of allItems) {
    for (const itemWarning of item.warnings) {
      warningCounts[itemWarning.code] = (warningCounts[itemWarning.code] ?? 0) + 1;
    }
  }
  const filteredItems = warning ? allItems.filter((item) => item.warnings.some((itemWarning) => itemWarning.code === warning)) : allItems;
  const total = filteredItems.length;
  const items = filteredItems.slice((page - 1) * limit, page * limit);
  const response: ItemAnalysisResponse = {
    period,
    thresholds: ITEM_ANALYSIS_THRESHOLDS,
    summary: {
      versionedResponses: allItems.reduce((sum, item) => sum + item.exposures, 0),
      analyzedItems: allItems.length,
      eligibleItems: allItems.filter((item) => item.exposures >= ITEM_ANALYSIS_THRESHOLDS.minSampleSize).length,
      lowSampleItems: allItems.filter((item) => item.exposures < ITEM_ANALYSIS_THRESHOLDS.minSampleSize).length,
      warningCounts,
    },
    items,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
  return res.status(200).json({ success: true, data: response });
}
function parseQuery(req: VercelRequest):
  | {
      ok: true;
      value: {
        period: ItemAnalysisPeriod;
        page: number;
        limit: number;
        setId: string;
        subjectArea: string;
        difficulty: Difficulty | '';
        warning: ItemAnalysisWarningCode | '';
      };
    }
  | { ok: false; error: string } {
  const period = String(req.query.period ?? 'month') as ItemAnalysisPeriod;
  if (!(period in PERIOD_DAYS)) return { ok: false, error: 'Invalid period' };
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 25));
  const difficulty = String(req.query.difficulty ?? '') as Difficulty | '';
  if (difficulty && !DIFFICULTIES.includes(difficulty as Difficulty)) {
    return { ok: false, error: 'Invalid difficulty' };
  }
  const warning = String(req.query.warning ?? '') as ItemAnalysisWarningCode | '';
  if (warning && !WARNING_CODES.has(warning)) return { ok: false, error: 'Invalid warning' };
  return {
    ok: true,
    value: {
      period,
      page,
      limit,
      setId: String(req.query.setId ?? '').trim(),
      subjectArea: String(req.query.subjectArea ?? '').trim(),
      difficulty,
      warning,
    },
  };
}
