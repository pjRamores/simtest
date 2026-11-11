/*eslint-disable no-console*/
/**
 * Per-exam default question-set seeder.
 *
 * Every exam in the registry lives in its own database {{@link simtest_<slug>}}.
 * This module seeds a canonical "default" question set -- plus published,
 * realistic questions drawn from a curated {{@link BANK}} and matched to each
 * exam's own subjects -- into that exam's database, so each exam type ships
 * with a ready-to-use set. Subjects with no matching family fall back to a
 * clearly-labelled placeholder item.
 *
 * Idempotent: re-running skips inserting questions when the set already has
 * some (unless `clean` is passed, which wipes the set's questions first).
 */
import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { BANK, resolveFamily } from './seed-question-bank.js';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'very_hard'];
const LABELS = ['A', 'B', 'C', 'D'];

/**
 * Deterministic 24-hex ObjectId derived from a string (stable across runs).
 */
function stableObjectId(seed) {
    return new ObjectId(createHash('md5').update(seed).digest('hex').slice(0, 24));
}

/**
 * Place the correct answer at position `pos` (0-3) and fill the remaining
 * slots with the distractors in order, so answer keys spread across A-D.
 */
function rotateChoices(correct, distractors, pos) {
    const texts = [];
    let d = 0;
    for (let i = 0; i < LABELS.length; i++) {
        texts.push(i === pos ? correct : distractors[d++]);
    }
    return {
        choices: texts.map((text, i) => ({ label: LABELS[i], text: String(text) })),
        correctAnswer: LABELS[pos],
    };
}

/**
 * A cleaner-than-placeholder fallback item for subjects with no curated family.
 */
function fallbackEntry(exam, subject, i) {
    return {
        stem: `${subject.label} (${exam.shortName}) - item ${i}: Which of the following best reflects a core concept assessed in the ${subject.label} section?`,
        correct: 'A solid grasp of fundamental ${subject.label} principles.',
        distractors: [
            `${subject.label} is not covered by the ${exam.shortName}.`,
            'Memorizing answers without understanding ${subject.label}.',
            'Skipping ${subject.label} preparation entirely.',
        ],
        subtopic: subject.label,
        difficulty: DIFFICULTIES[(i - 1) % DIFFICULTIES.length],
        rationale: 'Seeded placeholder for ${subject.label}. Replace with real content via the admin question workflow.',
    };
}

/**
 * Build published questions for one exam, drawing realistic items from the
 * curated bank per subject and rotating the answer key across A-D.
 */
function buildQuestionsForExam(exam, setId, samplesPerSubject, now) {
    const docs = [];
    let rotation = 0;
    for (const subject of exam.subjects) {
        const family = resolveFamily(subject.key);
        const bank = family ? BANK[family] : null;
        // Use up to `samplesPerSubject` distinct items; never repeat a stem.
        const count = bank ? Math.min(bank.length, samplesPerSubject) : samplesPerSubject;
        for (let i = 0; i < count; i++) {
            const entry = bank ? bank[i] : fallbackEntry(exam, subject, i + 1);
            const { choices, correctAnswer } = rotateChoices(entry.correct, entry.distractors, rotation % LABELS.length);
            rotation += 1;
            docs.push({
                setId,
                type: 'multiple_choice',
                passageId: null,
                subjectArea: subject.key,
                subtopic: entry.subtopic || subject.label,
                difficulty: entry.difficulty || DIFFICULTIES[i % DIFFICULTIES.length],
                questionText: entry.stem,
                choices,
                correctAnswer,
                rationale: entry.rationale || `Reference answer for ${subject.label}`,
                tags: family ? ['sample', exam.slug, family] : ['sample', exam.slug],
                mediaAssetIds: [],
                flagCount: 0,
                publicationStatus: 'published',
                isDeleted: false,
                createdAt: now,
                updatedAt: now,
            });
        }
    }
    return docs;
}
/**
 * Build the question_sets config document from the generated questions.
 */
function buildSetConfig(exam, setId, docs, now) {
  const countBySubject = new Map();
  const countByDifficulty = { easy: 0, medium: 0, hard: 0, very_hard: 0 };
  for (const doc of docs) {
    countBySubject.set(doc.subjectArea, (countBySubject.get(doc.subjectArea) || 0) + 1);
    if (countByDifficulty[doc.difficulty] !== null) countByDifficulty[doc.difficulty] += 1;
  }

  const distribution = {};
  let totalTimeLimit = 0;
  for (const subject of exam.subjects) {
    const questions = countBySubject.get(subject.key) || 0;
    const timeLimit = Math.max(1, Number(subject.timeLimit) || 30);
    distribution[subject.key] = { questions, timeLimit };
    totalTimeLimit += timeLimit;
  }

  const total = docs.length;
  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);
  const fallbackMix = exam.examConfig?.difficultyMix ?? { easy: 25, medium: 40, hard: 25, very_hard: 10 };
  const difficultyMix =
    total > 0
      ? {
          easy: pct(countByDifficulty.easy),
          medium: pct(countByDifficulty.medium),
          hard: pct(countByDifficulty.hard),
          very_hard: pct(countByDifficulty.very_hard),
        }
      : {
          easy: Number(fallbackMix.easy) || 0,
          medium: Number(fallbackMix.medium) || 0,
          hard: Number(fallbackMix.hard) || 0,
          very_hard: Number(fallbackMix.very_hard) || 0,
        };

  return {
    setId,
    name: `${exam.shortName} Default Set`,
    description: `Seeded default question set for ${exam.fullExamName}`,
    isActive: true,
    priority: 0,
    distribution,
    difficultyMix,
    totalQuestions: total,
    totalTimeLimit,
    updatedAt: now,
  };
}

/**
 * Seed a default question set (and sample questions) for one exam into `db`.
 *
 * @param {import("mongodb").Db} db The exam's own database.
 * @param {object} exam An ExamDefinition from the shared registry.
 * @param {{samplesPerSubject?: number, clean?: boolean}} [opts]
 * @returns {Promise<{setId: string, questionsSeeded: number}>}
 */
export async function seedExamSet(db, exam, opts = {}) {
  const samplesPerSubject = Number.isFinite(opts.samplesPerSubject) ? opts.samplesPerSubject : 6;
  const clean = Boolean(opts.clean);
  const now = new Date();
  const setId = stableObjectId(`set:${exam.slug}`).toString();

  if (clean) {
    await db.collection('questions').deleteMany({ setId });
  }

  let questionsSeeded = 0;
  const existing = await db.collection('questions').countDocuments({ setId, isDeleted: { $ne: true } });
  let docs = [];
  if (existing === 0 && samplesPerSubject > 0 && exam.subjects.length > 0) {
    docs = buildQuestionsForExam(exam, setId, samplesPerSubject, now);
    if (docs.length > 0) {
      await db.collection('questions').insertMany(docs);
      questionsSeeded = docs.length;
    }
  }

  // When re-seeding an existing set, derive the config from what is stored.
  if (docs.length === 0) {
    docs = await db
      .collection('questions')
      .find({ setId, isDeleted: { $ne: true } }, { projection: { subjectArea: 1, difficulty: 1 } })
      .toArray();
  }

  const config = buildSetConfig(exam, setId, docs, now);
  await db.collection('question_sets').updateOne(
    { _id: new ObjectId(setId) },
    {
      $set: config,
      $setOnInsert: { _id: new ObjectId(setId), assignmentCount: 0, createdAt: now },
    },
    { upsert: true },
  );
  return { setId, questionsSeeded };
}