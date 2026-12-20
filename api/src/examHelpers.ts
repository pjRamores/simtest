import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { extractToken } from './auth.js';
import { getCoreDb } from './db.js';
import { getExamDbForRequest } from './examRequest.js';
import type { QuestionChoice, MatchPrompt, UserAnswer } from '@simtest/shared';

const ANSWER_LABELS = ['A', 'B', 'C', 'D'] as const;

/**
 * Validate and normalize a user answer of any question type.
 *
 * Returns the sanitized answer (`null` when cleared), or `undefined` when the
 * payload is malformed and should be rejected. Accepts:
 * - a single label string (`multiple_choice` / `passage_based`)
 * - an array of labels (`multiple_response` / `ordering`)
 * - a prompt-key → label map (`matching`)
 */
export function sanitizeUserAnswer(answer: unknown): UserAnswer | undefined {
  if (answer === null || answer === undefined) return null;
  if (typeof answer === 'string') {
    const s = answer.trim();
    if (s.length === 0) return null;
    return s.length <= 8 ? s : undefined;
  }
  if (Array.isArray(answer)) {
    if (answer.length > 40) return undefined;
    const arr: string[] = [];
    for (const x of answer) {
      if (typeof x !== 'string') return undefined;
      const t = x.trim();
      if (t.length === 0 || t.length > 8) return undefined;
      arr.push(t);
    }
    return arr;
  }
  if (typeof answer === 'object') {
    const entries = Object.entries(answer as Record<string, unknown>);
    if (entries.length > 40) return undefined;
    const obj: Record<string, string> = {};
    for (const [k, v] of entries) {
      const key = k.trim();
      if (typeof v !== 'string') return undefined;
      const val = v.trim();
      if (key.length === 0 || key.length > 16 || val.length === 0 || val.length > 8) return undefined;
      obj[key] = val;
    }
    return obj;
  }
  return undefined;
}

function isAnswerLabel(value: unknown): value is 'A' | 'B' | 'C' | 'D' {
  return typeof value === 'string' && ANSWER_LABELS.includes(value as 'A' | 'B' | 'C' | 'D');
}

function normalizeChoices(choices: QuestionChoice[]): QuestionChoice[] {
  const byLabel = new Map<'A' | 'B' | 'C' | 'D', QuestionChoice>();

  for (const choice of choices) {
    if (!choice || !isAnswerLabel(choice.label) || typeof choice.text !== 'string') continue;
    if (!byLabel.has(choice.label)) {
      byLabel.set(choice.label, { label: choice.label, text: choice.text });
    }
  }

  const normalized = ANSWER_LABELS.map((label) => byLabel.get(label)).filter((choice): choice is QuestionChoice => Boolean(choice));

  if (normalized.length >= 2) {
    return normalized;
  }

  // Fallback for malformed source data: preserve first 4 textual choices and relabel.
  return choices
    .filter((choice) => choice && typeof choice.text === 'string')
    .slice(0, ANSWER_LABELS.length)
    .map((choice, index) => ({
      label: ANSWER_LABELS[index] ?? 'A',
      text: choice.text,
    }));
}

export interface AuthedSessionContext {
  userOid: ObjectId;
  sessionOid: ObjectId;
  /**
   * @deprecated Alias of {@link coreDb}. Use `examDb` for exam content
   * (questions, passages, exam_sessions, practice_*) and `coreDb` for
   * cross-exam data (users, gamification, settings).
   */
  db: Awaited<ReturnType<typeof getCoreDb>>;
  /** Core (cross-exam) database: users, gamification, platform settings, ... */
  coreDb: Awaited<ReturnType<typeof getCoreDb>>;
  /** Per-exam content database for the exam targeted by this request. */
  examDb: Awaited<ReturnType<typeof getCoreDb>>;
}
/**

 * Authenticate request and resolve a sessionId from query/body.
 * Returns null after writing an error response.
 */

export async function requireSessionAccess(req: VercelRequest, res: VercelResponse): Promise<AuthedSessionContext | null> {
  const payload = extractToken(req);
  if (!payload) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return null;
  }
  if (!ObjectId.isValid(payload.userId)) {
    res.status(401).json({ success: false, error: 'Unauthorized' });
    return null;
  }

  const sessionId =
    (typeof (req as any).params?.sessionId === 'string' && (req as any).params.sessionId) ||
    (typeof req.query.sessionId === 'string' && req.query.sessionId) ||
    (typeof (req.body as Record<string, unknown>)?.sessionId === 'string' ? ((req.body as Record<string, unknown>).sessionId as string) : undefined);

  if (!sessionId || !ObjectId.isValid(sessionId)) {
    res.status(400).json({ success: false, error: 'Valid sessionId is required' });
    return null;
  }

  const coreDb = await getCoreDb();
  const examDb = await getExamDbForRequest(req);
  const userOid = new ObjectId(payload.userId);
  const sessionOid = new ObjectId(sessionId);
  // Ownership check: the session must belong to the calling user. Handlers
  // re-fetch the session for their own needs; this is a cheap covered guard.
  const owned = await examDb.collection('exam_sessions').findOne({ _id: sessionOid, userId: userOid }, { projection: { _id: 1 } });
  if (!owned) {
    res.status(404).json({ success: false, error: 'Session not found' });
    return null;
  }
  return {
    db: coreDb,
    coreDb,
    examDb,
    userOid,
    sessionOid,
  };
}

/** Fisher-Yates shuffle (in-place). */
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Randomize the order of choices and remap labels so each session has its own answer key.
 */
export function randomizeChoicesForSession(
  choices: QuestionChoice[],
  originalCorrectAnswer: 'A' | 'B' | 'C' | 'D',
): { choices: QuestionChoice[]; correctAnswer: 'A' | 'B' | 'C' | 'D'} {
  const normalizedChoices = normalizeChoices(choices);
  if (normalizedChoices.length === 0) {
    return {
      choices: [],
      correctAnswer: isAnswerLabel(originalCorrectAnswer) ? originalCorrectAnswer : 'A',
    };
  }

  const effectiveOriginalCorrect = normalizedChoices.some((choice) => choice.label === originalCorrectAnswer) ? originalCorrectAnswer : normalizedChoices[0].label;

  const randomized = shuffle(
    normalizedChoices.map((choice) => ({
      originalLabel: choice.label,
      text: choice.text,
    })),
  );
  const labels: Array<'A' | 'B' | 'C' | 'D'> = [...ANSWER_LABELS];

  let remappedCorrectAnswer: 'A' | 'B' | 'C' | 'D' = effectiveOriginalCorrect as 'A' | 'B' | 'C' | 'D';
  const remappedChoices = randomized.map((choice, index) => {
    const nextLabel = labels[index] ?? 'A';
    if (choice.originalLabel === effectiveOriginalCorrect) {
      remappedCorrectAnswer = nextLabel;
    }
    return {
      label: nextLabel,
      text: choice.text,
    };
  });

  return {
    choices: remappedChoices,
    correctAnswer: remappedCorrectAnswer,
  };
}

/** Produce a dynamic option label for a 0-based index: A..Z, then AA, AB, ... */
export function labelForIndex(index: number): string {
  let n = index;
  let label = '';
  do {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return label;
}
export interface RandomizedSessionQuestion {
  choices: QuestionChoice[];
  correctAnswer: string | null;
  correctAnswers?: string[];
  correctOrder: string[];
  correctMatches?: Record<string, string>;
  matchPrompts?: MatchPrompt[];
}

/**
 * Randomize a question for a session across every supported type.
 *
 * Choices are shuffled and relabeled (A, B, C, ... in the new display order) so
 * each session gets its own answer key. The correct-answer fields are remapped
 * to the new labels:
 * - `multiple_choice` / `passage_based`: `correctAnswer`
 * - `multiple_response`: `correctAnswers`
 * - `ordering`: `correctOrder` (items are the shuffled choices)
 * - `matching`: `correctMatches` values (responses are the shuffled choices);
 *   `matchPrompts` display order is also shuffled (keys are preserved).
 */

export function randomizeQuestionForSession(input: {
  type?: string;
  choices: QuestionChoice[];
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
  matchPrompts?: MatchPrompt[];
}): RandomizedSessionQuestion {
  const valid = (input.choices ?? []).filter((c): c is QuestionChoice => Boolean(c) && typeof c.label === 'string' && typeof c.text === 'string');

  if (valid.length === 0) {
    return { 
      choices: [], 
      correctAnswer: input.correctAnswer ?? null,
      correctOrder: []
    };
  }

  const shuffled = shuffle(valid.map((c) => ({ oldLabel: c.label, text: c.text })));
  const remap = new Map<string, string>();
  const choices: QuestionChoice[] = shuffled.map((c, i) => {
    const newLabel = labelForIndex(i);
    remap.set(c.oldLabel, newLabel);
    return { label: newLabel, text: c.text };
  });
  const mapLabel = (label: string) => remap.get(label) ?? label;

  const out: RandomizedSessionQuestion = { 
    choices, 
    correctAnswer: null,
    correctOrder: []
  };

  if (input.correctAnswer !== null && input.correctAnswer !== '') {
    out.correctAnswer = mapLabel(String(input.correctAnswer));
  }
  if (Array.isArray(input.correctAnswers)) {
    out.correctAnswers = input.correctAnswers.map((l) => mapLabel(String(l)));
  }
  if (Array.isArray(input.correctOrder)) {
    out.correctOrder = input.correctOrder.map((l) => mapLabel(String(l)));
  }
  if (input.correctMatches && typeof input.correctMatches === 'object') {
    const cm: Record<string, string> = {};
    for (const [k, v] of Object.entries(input.correctMatches)) {
      cm[k] = mapLabel(String(v));
    }
    out.correctMatches = cm;
  }
  if (Array.isArray(input.matchPrompts)) {
    out.matchPrompts = shuffle(input.matchPrompts.map((p) => ({ key: p.key, text: p.text })));
  }

  return out;
}
