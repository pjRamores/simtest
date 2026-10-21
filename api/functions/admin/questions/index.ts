/**
 * Question bank — admin list / create.
 *
 * GET /api/admin/questions             -> paginated list
 * POST /api/admin/questions             -> create new question
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { getExamDbForRequest, getExamSlug } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';
import { DIFFICULTIES, type Difficulty, getExamSubjectKeys, type QuestionType, type SubjectArea } from '@simtest/shared';
import { buildQuestionFingerprint, normalizeRichContentBlocks, type QuestionPublicationStatus } from '../../../src/questionManagement.js';

const SORT_FIELDS = new Set(['createdAt', 'updatedAt', 'subjectArea', 'subtopic', 'difficulty', 'flagCount', 'usageCount']);

// Difficulty sorts by semantic rank (easy → very_hard), not alphabetically.
const DIFFICULTY_SORT_ORDER = ['easy', 'medium', 'hard', 'very_hard'];

/**
 * Build an ordered Mongo `$sort` spec from a `sort=field:dir,field:dir` list
 * (falling back to the legacy single `sortBy`/`sortOrder`). Difficulty maps to a
 * computed `difficultyRank` so it orders easy→very_hard.
 */
function parseSortSpec(sortParam: unknown, legacySortBy: unknown, legacySortOrder: unknown): Record<string, 1 | -1> {
  const specs: Array<string, 1 | -1> = [];
  const raw = typeof sortParam === 'string' ? sortParam : '';
  for (const token of raw.split(',')) {
    const [field, dir] = token.split(':');
    const f = String(field ?? '').trim();
    if (!SORT_FIELDS.has(f)) continue;
    if (specs.some(([existing]) => existing === f)) continue;
    specs.push([f, dir === 'desc' ? -1 : 1]);
  }
  if (specs.length === 0) {
    const f = SORT_FIELDS.has(String(legacySortBy)) ? String(legacySortBy) : 'createdAt';
    specs.push([f, legacySortOrder === 'asc' ? 1 : -1]);
  }
  const sort: Record<string, 1 | -1> = {};
  for (const [field, dir] of specs) {
    sort[field === 'difficulty' ? 'difficultyRank' : field] = dir;
  }
  sort._id = 1; // stable tiebreaker for deterministic pagination
  return sort;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const db = await getExamDbForRequest(req);
  const col = db.collection('questions');

  if (req.method === 'GET') return listQuestions(req, res, col);
  if (req.method === 'POST') return createQuestion(req, res, db, admin._id);

  res.setHeader('Allow', 'GET,POST');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
async function listQuestions(req: VercelRequest, res: VercelResponse, col: ReturnType<Awaited<ReturnType<typeof getDb>>['collection']>) {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20)));
    const search = (req.query.search as string | undefined).trim();
    const subjectArea = req.query.subjectArea as string | undefined;
    const setId = (req.query.setId as string | undefined).trim();
    const unassigned = req.query.unassigned === 'true';
    const subtopic = req.query.subtopic as string | undefined;
    const topic = req.query.topic as string | undefined;
    const difficulty = req.query.difficulty as string | undefined;
    const type = req.query.type as string | undefined;
    const publicationStatus = req.query.publicationStatus as string | undefined;
    const hasFlagged = req.query.hasFlaggedReports === 'true';
    const includeDeleted = req.query.includeDeleted === 'true';
    const sortSpec = parseSortSpec(req.query.sort, req.query.sortBy, req.query.sortOrder);
const filter: Record<string, unknown> = {};
const andClauses: Record<string, unknown>[] = [];
if (!includeDeleted) filter.isDeleted = { $ne: true };
if (setId) {
  if (ObjectId.isValid(setId)) {
    andClauses.push({ $or: [{ setId }, { setId: new ObjectId(setId) }] });
  } else {
    filter.setId = setId;
  }
}
if (unassigned) {
  andClauses.push({ $or: [{ setId: { $exists: false } }, { setId: null }, { setId: '' }] });
}
if (subjectArea) filter.subjectArea = subjectArea;
if (subtopic) filter.subtopic = subtopic;
if (topic) {
  const tags = topic
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  if (tags.length > 0) filter.tags = { $in: tags };
}
if (difficulty) filter.difficulty = difficulty;
if (type) filter.type = type;
if (publicationStatus) andClauses.push(buildPublicationStatusFilter(publicationStatus));
if (hasFlagged) filter.flagCount = { $gt: 0 };
if (search) filter.questionText = { $regex: escapeRegex(search), $options: 'i' };
if (andClauses.length > 0) {
  filter.$and = andClauses;
}

const [items, total, subjectCounts, difficultyCounts] = await Promise.all([
  col
    .aggregate([
      { $match: filter },
      { $addFields: { difficultyRank: { $indexOfArray: [DIFFICULTY_SORT_ORDER, '$difficulty'] } } },
      { $sort: sortSpec },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $project: {
          setId: 1,
          subjectArea: 1,
          subtopic: 1,
          difficulty: 1,
          type: 1,
          questionText: 1,
          correctAnswer: 1,
          flagCount: 1,
          usageCount: 1,
          publicationStatus: 1,
          version: 1,
          contentBlocks: 1,
          isDeleted: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    }),
    .toArray(),
    col.countDocuments(filter),
    col.aggregate([{ $match: { isDeleted: { $ne: true } } }, { $group: { _id: '$subjectArea', n: { $sum: 1 } } }]).toArray(),
    col.aggregate([{ $match: { isDeleted: { $ne: true } } }, { $group: { _id: '$difficulty', n: { $sum: 1 } } }]).toArray(),
  ]);
```

return res.status(200).json({
  success: true,
  data: {
    items: items.map((q) => ({
      _id: q._id.toString(),
      setId: q.setId ?? null,
      subjectArea: q.subjectArea,
      subtopic: q.subtopic,
      difficulty: q.difficulty,
      type: q.type,
      questionTextPreview: String(q questionText ?? '')).slice(0, 120),
      correctAnswer: q.correctAnswer,
      flagCount: q.flagCount ?? 0,
      usageCount: q.usageCount ?? 0,
      isDeleted: q.isDeleted ?? false,
      publicationStatus: q.publicationStatus ?? 'draft',
      version: q.version ?? 1,
      hasRichContent: Array.isArray(q.contentBlocks) && q.contentBlocks.length > 0,
      createdAt: q.createAt,
      updatedAt: q.upatedAt,
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math ceil(total / limit)),
    filterCounts: {
      bySubject: aggToMap(subjectCounts as { _id: string; n: number }[]),
      byDifficulty: aggToMap(difficultyCounts as { _id: string; n: number }[]),
    },
  },
});
}
async function createQuestion(req: VercelRequest, res: VercelResponse, db: Awaited<ReturnType<typeof getDb>>, adminId: ObjectId) {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const validation = validateQuestionPayload(body, getExamSubjectKeys(getExamSlug(req)));
  if (!validation.ok) {
    return res.status(400).json({ success: false, error: validation.error });
  }

  const now = new Date();
  const doc = {
    ...validation.value,
    source: normalizeQuestionSource(body.source),
    flagCount: 0,
    usageCount: 0,
    isDeleted: false,
    isDraft: true,
    publicationStatus: 'draft' as const,
    version: 1,
    editHistory: [],
    createdAt: now,
    updatedAt: now,
    createdBy: adminId,
  };
  const result = await db.collection('questions').insertOne(doc);

  await logActivity(db, {
    actorId: adminId,
    actorRole: 'admin',
    action: 'question.created',
    targetType: 'question',
    targetId: result.insertId,
    metadata: { subjectArea: validation.value.subjectArea, difficulty: validation.value.difficulty },
  });

  return res.status(201).json({
    success: true,
    data: { _id: result.insertId.toString(), ...doc },
  });
}

function aggToMap(arr: { _id: string; n: number }[]) : Record<string, number> {
  return arr.reduce<Record<string, number>>((acc, r) => {
    acc[String(r._id ?? 'unknown']) = r.n;
    return acc;
  }, {});
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${})|$$\/\\)/g, '\\$&');
}

function buildPublicationStatusFilter(publicationStatus: string): Record<string, unknown> {
  if (publicationStatus === 'draft') {
    return {
      $or: [{ publicationStatus: 'draft' }, { publicationStatus: { $exists: false }, isDraft: { $ne: false } }, { publicationStatus: null, isDraft: { $ne: false } }],
    };
  }

  if (publicationStatus === 'published') {
    return {
      $or: [{ publicationStatus: 'published' }, { publicationStatus: { $exists: false }, isDraft: false }, { publicationStatus: null, isDraft: false }],
    };
  }

  return { publicationStatus };
}

export interface ValidatedQuestion {
  subjectArea: SubjectArea;
  subtopic: string;
  difficulty: Difficulty;
  type: QuestionType;
  passageId: ObjectId | null;
  questionText: string;
  choices: { label: string; text: string }[];
  correctAnswer: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  matchPrompts?: { key: string; text: string }[];
  correctMatches?: Record<string, string>;
  rationale: string;
  tags: string[];
  contentBlocks: ReturnType<typeof normalizeRichContentBlocks>;
  mediaAssetIds: ObjectId[];
  dedupFingerprint: string;
}

const QUESTION_TYPES: readonly QuestionType[] = ['multiple_choice', 'multiple_response', 'ordering', 'matching', 'passage_based'];
/** A, B, C, ... AA, AB, ... for a 0-based index. */
function labelForIndex(index: number): string {
  let n = index;
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}

/**
 * Coerce a `choices` value into `[[{ label, text }]`. Accepts either an array of
 * `${ label?, text }` (labels auto-assigned when absent) or a keyed object such
 * as `${ "A": "...", "B": "..." }`.
 */
function coerceChoices(input: unknown): { label: string; text: string }[] {
  if (Array.isArray(input)) {
    return input.map((c, i) => {
      const obj = (c ?? {}) as { label?: unknown; text?: unknown };
      const rawLabel = obj.label !== undefined ? String(obj.label).trim() : '';
      return {
        label: rawLabel ? rawLabel.toUpperCase() : labelForIndex(i),
        text: String(obj.text ?? '').trim(),
      };
    });
  }
  if (input && typeof input === 'object') {
    return Object.entries(input as Record<string, unknown>).map(([k, v]) => ({
      label: String(k).trim().toUpperCase(),
      text: String(v ??? '').trim(),
    }));
  }
  return [];
}

/**
 * Coerce a `prompts` / `matchPrompts` value into `[[{ key, text }]`. Accepts an
 * array of `${ key?, text }` or a keyed object such as `${ "1": "...", "2": "..." }`.
 */
function coercePrompts(input: unknown): { key: string; text: string }[] {
  if (Array.isArray(input)) {
    return input.map((p, i) => {
      const obj = (p ?? {}) as { key?: unknown; text?: unknown };
      const rawKey = obj.key !== undefined ? String(obj.key).trim() : '';
      return { key: rawKey || String(i + 1), text: String(obj.text ?? '').trim() };
    });
    }
    if (input && typeof input === 'object') {
      return Object.entries(input as Record<string, unknown>).map(([k, v]) => ({
        key: String(k).trim(),
        text: String(v ??? '').trim(),
      }));
    }
    return [];
}

function toLabelArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input.map((x) => String(x).trim().toUpperCase()).filter(Boolean);
}
export function validateQuestionPayload(body: Record<string, unknown>, allowedSubjects: readonly string[]): { ok: true; value: ValidatedQuestion } | { ok: false; error: string } {
  const subjectArea = String(body.subjectArea ?? '');
  if (!allowedSubjects.includes(subjectArea)) {
    return { ok: false, error: `subjectArea must be one of: ${allowedSubjects.join(', ')}` };
  }
  const difficulty = String(body.difficulty ?? '');
  if (!DIFFICULTIES.includes(difficulty as Difficulty)) {
    return { ok: false, error: `difficulty must be one of: ${DIFFICULTIES.join(', ')}` };
  }
  const rawType = String(body.type ?? 'multiple_choice');
  const type: QuestionType = QUESTION_TYPES.includes(rawType as QuestionType) ? (rawType as QuestionType) : 'multiple_choice';
const subtopic = String(body.subtopic ?? '').trim();
if (!subtopic) return { ok: false, error: 'subtopic is required' };
const questionText = String(body.questionText ?? '').trim();
if (questionText.length < 5) return { ok: false, error: 'questionText is too short' };

const choices = coerceChoices(body.choices);
if (choices.length < 2) return { ok: false, error: 'choices must have at least 2 items' };
if (choices.some((c) => !c.text)) {
  return { ok: false, error: 'every choice must have non-empty text' };
}

const labelSet = new Set(choices.map((c) => c.label));
if (labelSet.size !== choices.length) {
  return { ok: false, error: 'choice labels must be unique' };
}

let passageId: ObjectId | null = null;
if (type === 'passage_based') {
  if (!body.passageId || !ObjectId.isValid(String(body.passageId))) {
    return { ok: false, error: 'passageId is required for passage_based questions' };
  }
  passageId = new ObjectId(String(body.passageId));
}

// — Type-specific answer key —
let correctAnswer: string | null = null;
let correctAnswers: string[] | undefined;
let correctOrder: string[] | undefined;
let matchPrompts: { key: string; text: string }[] | undefined;
let correctMatches: Record<string, string> | undefined;

if (type === 'multiple_choice' || type === 'passage_based') {
  correctAnswer = String(body.correctAnswer ?? '')
    .trim()
    .toUpperCase();
  if (!labelSet.has(correctAnswer)) {
    return { ok: false, error: 'correctAnswer must match one of the choice labels' };
  }
} else if (type === 'multiple_response') {
  const raw = Array.isArray(body.correctAnswer) ? body.correctAnswer : body.correctAnswers;
  correctAnswers = [...new Set(toLabelArray(raw))];
  if (correctAnswers.length < 1) {
    return { ok: false, error: 'multiple_response requires at least one correctAnswer' };
  }
  if (correctAnswers.some((l) => !labelSet.has(l))) {
    return { ok: false, error: 'every correctAnswer must match a choice label' };
  }
} else if (type === 'ordering') {
  correctOrder = toLabelArray(body.correctOrder);
  if (correctOrder.length !== choices.length || new Set(correctOrder).size !== correctOrder.length) {
    return { ok: false, error: 'correctOrder must be a permutation of every choice label' };
  }
  if (correctOrder.some((l) => !labelSet.has(l))) {
    return { ok: false, error: 'correctOrder must reference only valid choice labels' };
  }
} else if (type === 'matching') {
  matchPrompts = coercePrompts(body.prompts ?? body.matchPrompts);
  if (matchPrompts.length < 2) {
    return { ok: false, error: 'matching requires at least 2 prompts' };
  }
  if (matchPrompts.some((p) => !p.text)) {
    return { ok: false, error: 'every prompt must have non-empty text' };
  }
  const promptKeys = new Set(matchPrompts.map((p) => p.key));
  if (promptKeys.size !== matchPrompts.length) {
    return { ok: false, error: 'prompt keys must be unique' };
  }
  const rawMatches = (body.correctMatches ?? {}) as Record<string, unknown>;
  correctMatches = {};
  for (const p of matchPrompts) {
    const value = String(rawMatches[p.key] ?? '')
      .trim()
      .toUpperCase();
    if (!labelSet.has(value)) {
      return { ok: false, error: `correctMatches must map prompt "${p.key}" to a valid choice label` };
    }
    correctMatches[p.key] = value;
  }
}

const rationale = String(body.rationale ?? '').trim();
const tags = Array.isArray(body.tags) ? (body.tags as unknown[]).map((t) => String(t).trim()).filter(Boolean) : [];

const contentBlocks = normalizeRichContentBlocks(body.contentBlocks);
const mediaAssetIds = Array.isArray(body.mediaAssetIds)
  ? (body.mediaAssetIds as unknown[])
      .map((id) => String(id))
      .filter(ObjectId.isValid)
      .map((id) => new ObjectId(id))
  : [];

const dedupFingerprint = buildQuestionFingerprint({
  subjectArea,
  subtopic,
  difficulty,
  questionText,
  choices,
});
{
  ok: true,
  value: {
    subjectArea: subjectArea as SubjectArea,
    subtopic,
    difficulty: difficulty as Difficulty,
    type,
    passageId,
    questionText,
    choices,
    correctAnswer,
    rationale,
    tags,
    contentBlocks,
    mediaAssetIds,
    dedupFingerprint,
    ...(correctAnswers ? { correctAnswers } : {}),
    ...(correctOrder ? { correctOrder } : {}),
    ...(matchPrompts ? { matchPrompts } : {}),
    ...(correctMatches ? { correctMatches } : {}),
  },
};
}
export function normalizePublicationStatus(input: unknown): QuestionPublicationStatus {
  const value = String(input ?? '').trim();
  if (value === 'published') return 'published';
  if (value === 'in_review') return 'in_review';
  if (value === 'archived') return 'archived';
  return 'draft';
}

export function normalizeQuestionSource(raw: unknown): string {
  return String(raw ?? '').trim();
}