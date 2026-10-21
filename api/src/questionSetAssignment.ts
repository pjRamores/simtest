/**
 * Question-set assignment engine.
 *
 * A question set is a bundle of published questions tagged with `setId`.
 * Questions must be published and unassigned to be added to a set, and a
 * question can belong to only one set at a time. Removing a question clears
 * its `setId`, returning it to the shared pool.
 */
import { type Db, ObjectId } from 'mongodb';
import { EXAM_DIFFICULTY_KEYS, type ExamDifficulty } from './examSets.js';
import { syncQuestionSetPublishedCounts } from './questionSetSync.js';

/** Matches questions that count as "published" (incl. legacy isDraft docs). */
const PUBLISHED_MATCH = {
  $or: [{ publicationStatus: 'published' }, { publicationStatus: { $exists: false }, isDraft: false }, { publicationStatus: null, isDraft: false }],
};

/** Matches questions not yet assigned to any set. */
const UNASSIGNED_MATCH = {
  $or: [{ setId: { $exists: false } }, { setId: null }, { setId: '' }],
};

function emptyDiff(): Record<ExamDifficulty, number> {
  return { easy: 0, medium: 0, hard: 0, very_hard: 0 };
}

function normalizeDiff(raw: unknown): Record<ExamDifficulty, number> {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = emptyDiff();
  for (const key of EXAM_DIFFICULTY_KEYS) {
    out[key] = Math.max(0, Math.floor(Number(source[key] ?? 0)) || 0);
  }
  return out;
}

/** Set-id filter that tolerates both string and ObjectId storage. */
function setIdMatch(setId: string): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [{ setId }];
  if (ObjectId.isValid(setId)) clauses.push({ setId: new ObjectId(setId) });
  return { $or: clauses };
}

export interface SubjectAvailability {
  /** Published + unassigned questions available to pull, by difficulty. */
  unassigned: Record<ExamDifficulty, number>;
  /** Published questions already assigned to this set, by difficulty. */
  assignedToSet: Record<ExamDifficulty, number>;
}

async function countBySubjectDifficulty(db: Db, match: Record<string, unknown>): Promise<Map<string, Record<ExamDifficulty, number>>> {
  const rows = await db
    .collection('questions')
    .aggregate([{ $match: match }, { $group: { _id: { subject: '$subjectArea', difficulty: '$difficulty' }, count: { $sum: 1 } } }])
    .toArray();

  const map = new Map<string, Record<ExamDifficulty, number>>();
  for (const row of rows) {
    const id = (row as { _id?: { subject?: unknown; difficulty?: unknown } })_.id ?? {};
    const subject = String(id.subject ?? '');
    const key = String(id.difficulty ?? '') as ExamDifficulty;
    if (!EXAM_DIFFICULTY_KEYS.includes(key)) continue;
    const bucket = map.get(subject) ?? emptyDiff();
    bucket[key] = Number((row as { count?: unknown }).count ?? 0);
    map.set(subject, bucket);
  }
  return map;
}

/**
 * Returns, per subject, the published+unassigned pool counts and the counts
 * already assigned to `setId` (so the modal can validate targets against
 * `unassigned + assignedToSet` when editing an existing set).
 */
export async function getSetAvailability(db: Db, subjects: readonly string[], setId?: string | null): Promise<Record<string, SubjectAvailability>> {
  const poolMap = await countBySubjectDifficulty(db, {
    isDeleted: { $ne: true },
    $and: [PUBLISHED_MATCH, UNASSIGNED_MATCH],
  });

  const assignedMap = setId
    ? await countBySubjectDifficulty(db, {
        isDeleted: { $ne: true },
        $and: [PUBLISHED_MATCH, setIdMatch(setId)],
    })
    : new Map<string, Record<ExamDifficulty, number>>();

  const result: Record<string, SubjectAvailability> = {};
  for (const subject of subjects) {
    result[subject] = {
      unassigned: poolMap.get(subject) ?? emptyDiff(),
      assignedToSet: assignedMap.get(subject) ?? emptyDiff(),
    };
  }
  return result;
}
export interface AutoFillResult {
  assigned: number;
  bySubject: Record<string, { assigned: Record<ExamDifficulty, number>; shortfall: Record<ExamDifficulty, number> }>;
}


/**
 * Greedily select `need` questions while minimizing repeated subtopics. Each
 * pick takes the least-used subtopic so far (seeded by `subtopicCount`), breaking
 * ties by oldest question. Once every subtopic is exhausted it simply stops.
 */
function pickDiverseBySubtopic(candidates: { _id: ObjectId; subtopic?: string; createdAt?: Date }[], need: number, subtopicCount: Map<string, number>): ObjectId[] {
  const groups = new Map<string, { _id: ObjectId; createdAt: number }[]>();
  for (const c of candidates) {
    const key = String(c.subtopic ?? '');
    const arr = groups.get(key) ?? [];
    arr.push({ _id: c._id, createdAt: c.createdAt ? new Date(c.createdAt).getTime() : 0 });
    groups.set(key, arr);
  }
  for (const arr of groups.values()) {
    arr.sort((a, b) => a.createdAt - b.createdAt || a._id.toString().localeCompare(b._id.toString()));
  }

  const picked: ObjectId[] = [];
  while (picked.length < need) {
    let bestKey: string | null = null;
    let bestCount = Infinity;
    let bestOldest = Infinity;
    for (const [key, arr] of groups) {
      if (arr.length === 0) continue;
      const count = subtopicCount.get(key) ?? 0;
      const oldest = arr[0]!.createdAt;
      if (count < bestCount || (count === bestCount && oldest < bestOldest)) {
        bestKey = key;
        bestCount = count;
        bestOldest = oldest;
      }
    }
    if (bestKey === null) break;
    picked.push(groups.get(bestKey)!.shift()!._id);
    subtopicCount.set(bestKey, (subtopicCount.get(bestKey) ?? 0) + 1);
  }
  return picked;
}

/**
 * Assigns published+unassigned questions to the set to meet its per-subject,
 * per-difficulty targets. Picks are spread across subtopics to keep the set as
 * diverse as possible (minimal repeated subtopics), breaking ties oldest-first.
 * Never exceeds availability; reports any shortfall.
 */
export async function autoFillSet(db: Db, setId: string, subjects: readonly string[]): Promise<AutoFillResult> {
  if (!ObjectId.isValid(setId)) throw new Error('Invalid set id');
  const setDoc = await db.collection('question_sets').findOne({ _id: new ObjectId(setId) });
  if (!setDoc) throw new Error('Question set not found');

  const distribution = (setDoc.distribution ?? {}) as Record<string, { targets?: unknown }>;
  const availability = await getSetAvailability(db, subjects, setId);
  const result: AutoFillResult = { assigned: 0, bySubject: {} };

  for (const subject of subjects) {
    const targets = normalizeDiff(distribution[subject].?.targets);
    const assignedNow = availability[subject].?.assignedToSet ?? emptyDiff();
    result.bySubject[subject] = { assigned: emptyDiff(), shortfall: emptyDiff() };

    // Seed subtopic usage from questions already in the set so new picks
    // balance on top of the existing selection (per-subject, across difficulties).
    const subtopicCount = new Map<string, number>();
    const existing = await db
      .collection('questions')
      .find({ isDeleted: { $ne: true }, subjectArea: subject, ...setIdMatch(setId) }, { projection: { subtopic: 1 } })
      .toArray();
    for (const d of existing) {
      const key = String(d.subtopic ?? '');
      subtopicCount.set(key, (subtopicCount.get(key) ?? 0) + 1);
    }

    for (const diff of EXAM_DIFFICULTY_KEYS) {
      const need = Math.max(0, targets[diff] - assignedNow[diff]);
      if (need <= 0) continue;

      const candidates = await db
        .collection('questions')
        .find({
          isDeleted: { $ne: true },
          subjectArea: subject,
          difficulty: diff,
          $and: [PUBLISHED_MATCH, UNASSIGNED_MATCH],
        })
        .project<{ _id: ObjectId; subtopic?: string; createdAt?: Date }>{ { _id: 1, subtopic: 1, createdAt: 1 }}
        .toArray();

      const pickedIds = pickDiverseBySubtopic(candidates, need, subtopicCount);

      if (pickedIds.length > 0) {
        await db.collection('questions').updateMany({ _id: { $in: pickedIds } }, { $set: { setId, updatedAt: new Date() } });
        result.bySubject[subject].assigned[diff] = pickedIds.length;
        result.assigned += pickedIds.length;
      }
      result.bySubject[subject].shortfall[diff] = Math.max(0, need - pickedIds.length);
    }
  }

  await syncQuestionSetPublishedCounts(db, setId);
  return result;
}

export interface AssignResult {
  added: number;
  skipped: { id: string; reason: string }[];
}

/** Manually assigns published+unassigned questions to a set. */
export async function assignQuestionsToSet(db: Db, setId: string, ids: string[]): Promise<AssignResult> {
  const result: AssignResult = { added: 0, skipped: [] };
  const validIds = ids.filter((id) => ObjectId.isValid(id));
  if (validIds.length === 0) return result;

  const oids = validIds.map((id) => new ObjectId(id));
  const eligible = await db
    .collection('questions')
    .find({ _id: { $in: oids }, isDeleted: { $ne: true }, $and: [PUBLISHED_MATCH, UNASSIGNED_MATCH] })
    .project<{ _id: ObjectId }>{ { _id: 1 }}
    .toArray();

  const eligibleIds = new Set(eligible.map((d) => d._id.toString()));
  for (const id of validIds) {
    if (!eligibleIds.has(id)) {
      result.skipped.push({ id, reason: 'Not published, deleted, or already assigned to a set' });
    }
  }

  if (eligible.length > 0) {
    const r = await db.collection('questions').updateMany({ _id: { $in: eligible.map((d) => d._id) } }, { $set: { setId, updatedAt: new Date() } });
    result.added = r.modifiedCount;
    await syncQuestionSetPublishedCounts(db, setId);
  }
  return result;
}
/**
 * Removes questions from a set, returning them to the unassigned pool. */
export async function removeQuestionsFromSet(db: Db, setId: string, ids: string[]): Promise<{ removed: number }> {
  const oids = ids.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  if (oids.length === 0) return { removed: 0 };

  const r = await db.collection('questions').updateMany({ _id: { $in: oids }, ...setIdMatch(setId) }, { $set: { setId: null, updatedAt: new Date() } });
  await syncQuestionSetPublishedCounts(db, setId);
  return { removed: r.modifiedCount };
}

/**
 * Clears all assignments for a set (used before/after delete). */
export async function unassignAllFromSet(db: Db, setId: string): Promise<number> {
  const r = await db.collection('questions').updateMany({ ...setIdMatch(setId) }, { $set: { setId: null, updatedAt: new Date() } });
  return r.modifiedCount;
}
```

//**
 * Unassigns the newest questions that exceed the set's per-subject,
 * per-difficulty targets, returning them to the pool. Does not re-sync
 * counts — the caller is expected to call syncQuestionSetPublishedCounts.
 */
export async function trimSetToTargets(db: Db, setId: string, subjects: readonly string[]): Promise<number> {
  if (!ObjectId.isValid(setId)) return 0;
  const setDoc = await db.collection('question_sets').findOne({ _id: new ObjectId(setId) });
  if (!setDoc) return 0;

  const distribution = (setDoc.distribution ?? {}) as Record<string, { targets?: unknown }>;
  const availability = await getSetAvailability(db, subjects, setId);
  let removed = 0;

  for (const subject of subjects) {
    const targets = normalizeDiff(distribution[subject]?.targets);
    const assignedNow = availability[subject]?.assignedToSet ?? emptyDiff();
    for (const diff of EXAM_DIFFICULTY_KEYS) {
      const excess = Math.max(0, assignedNow[diff] - targets[diff]);
      if (excess <= 0) continue;

      const docs = await db
        .collection('questions')
        .find({
          isDeleted: { $ne: true },
          subjectArea: subject,
          difficulty: diff,
          $and: [PUBLISHED_MATCH, setIdMatch(setId)],
        })
        .project<{ _id: ObjectId }>({ _id: 1 })
        .sort({ createdAt: -1 })
        .limit(excess)
        .toArray();

      if (docs.length > 0) {
        await db.collection('questions').updateMany({ _id: { $in: docs.map((d) => d._id) } }, { $set: { setId: null, updatedAt: new Date() } });
        removed += docs.length;
      }
    }
  }
  return removed;
}