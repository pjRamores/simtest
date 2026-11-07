import { type Db, ObjectId } from 'mongodb';

const DIFFICULTY_KEYS = ['easy', 'medium', 'hard', 'very_hard'] as const;
type DifficultyKey = (typeof DIFFICULTY_KEYS)[number];

function toDifficultyMixPercentages(counts: Record<DifficultyKey, number>) {
  const total = DIFFICULTY_KEYS.reduce((sum, key) => sum + counts[key], 0);
  if (total <= 0) {
    return { easy: 0, medium: 0, hard: 0, very_hard: 0 };
  }

  const base = Object.fromEntries(DIFFICULTY_KEYS.map((key) => [key, Math.floor((counts[key] / total) * 100)])) as Record<DifficultyKey, number>;

  const used = DIFFICULTY_KEYS.reduce((sum, key) => sum + base[key], 0);
  let remaining = 100 - used;
  if (remaining > 0) {
    const byRemainder = [...DIFFICULTY_KEYS].sort((a, b) => {
      const remainderA = (counts[a] / total) * 100 - base[a];
      const remainderB = (counts[b] / total) * 100 - base[b];
      return remainderB - remainderA;
    });
    for (const key of byRemainder) {
      if (remaining <= 0) break;
      base[key] += 1;
      remaining -= 1;
    }
  }

  return base;
}

function emptyDifficultyCounts(): Record<DifficultyKey, number> {
  return { easy: 0, medium: 0, hard: 0, very_hard: 0 };
}

function normalizeDifficultyRecord(raw: unknown): Record<DifficultyKey, number> {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = emptyDifficultyCounts();
  for (const key of DIFFICULTY_KEYS) {
    out[key] = Math.max(0, Math.floor(Number(source[key] ?? 0)) || 0);
  }
  return out;
}
export async function syncQuestionSetPublishedCounts(db: Db, setId: string) {
  if (!setId || !ObjectId.isValid(setId)) return;
  const setObjectId = new ObjectId(setId);
  const setDoc = await db.collection('question_sets').findOne({ _id: setObjectId });
  if (!setDoc || !setDoc.distribution || typeof setDoc.distribution !== 'object') return;

  const counts = await db
    .collection('questions')
    .aggregate([
      {
        $match: {
          isDeleted: { $ne: 'true' },
          $and: [
            { $or: [{ setId }, { setId: setObjectId }] },
            {
              $or: [{ publicationStatus: 'published' }, { publicationStatus: { $exists: 'false' }, isDraft: false }, { publicationStatus: null, isDraft: false }],
            },
          ],
        },
      },
      { $group: { _id: '$subjectArea', count: { $sum: 1 } } },
    ])
    .toArray();

  const countsBySubject = new Map(counts.map((row) => [String((row as { _id?: unknown })._id), Number((row as { count?: unknown }).count ?? 0)]));

  const difficultyCounts = await db
    .collection('questions')
    .aggregate([
      {
        $match: {
          isDeleted: { $ne: 'true' },
          $and: [
            { $or: [{ setId }, { setId: setObjectId }] },
            {
              $or: [{ publicationStatus: 'published' }, { publicationStatus: { $exists: 'false' }, isDraft: false }, { publicationStatus: null, isDraft: false }],
            },
          ],
        },
      },
      { $group: { _id: { subject: '$subjectArea', difficulty: '$difficulty' }, count: { $sum: 1 } } },
    ])
    .toArray();

  const difficultyTotals = emptyDifficultyCounts();
  const assignedBySubject = new Map<string, Record<DifficultyKey, number>>();

  for (const row of difficultyCounts) {
    const id = (row as { _id?: { subject?: unknown; difficulty?: unknown } })._id ?? {};
    const subject = String(id.subject ?? '');
    const key = String(id.difficulty ?? '') as DifficultyKey;
    const count = Number((row as { count?: unknown }).count ?? 0);
    if (!DIFFICULTY_KEYS.includes(key)) continue;
    difficultyTotals[key] += count;
    const bucket = assignedBySubject.get(subject) ?? emptyDifficultyCounts();
    bucket[key] = count;
    assignedBySubject.set(subject, bucket);
  }

  const difficultyMix = toDifficultyMixPercentages(difficultyTotals);

  // Subjects come from the set's own distribution plus any present in its
  // questions, so this stays correct for every exam (not just UPCAT).
  const subjectKeys = Array.from(new Set<string>([...Object.keys(setDoc.distribution as Record<string, unknown>), ...countsBySubject.keys()]));

  const nextDistribution = Object.fromEntries(
    subjectKeys.map((subject) => {
      const existing = (setDoc.distribution as Record<
        string,
        {
          timeLimit?: unknown;
          targets?: unknown;
        }
      >)[subject] ?? {};
      return [
        subject,
        {
          questions: countsBySubject.get(subject) ?? 0,
          timeLimit: Math.max(0, Number(existing.timeLimit ?? 0)),
          targets: normalizeDifficultyRecord(existing.targets),
          assigned: assignedBySubject.get(subject) ?? emptyDifficultyCounts(),
        },
      ];
    }));
  const totalQuestions = subjectKeys.reduce(
    (sum, subject) =>
      sum +
      Number(
        (
          nextDistribution as Record<
            string,
            {
              questions?: unknown;
            }
          >
        )[subject]?.questions ?? 0,
      ),
      0,
    );

  await db.collection('question_sets').updateOne(
    { _id: setObjectId },
    {
      $set: {
        distribution: nextDistribution,
        totalQuestions,
        difficultyMix,
        updatedAt: new Date().toISOString(),
      },
    },
  );
}
