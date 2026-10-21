import {
  DEFAULT_EXAM_SCORING,
  type ExamScoringConfig,
  finalizeScore,
  isAnswerCorrect,
  isAnswerProvided,
  type SessionScore,
  type SubjectArea,
  type UserAnswer,
} from '@simtest/shared';

/** @deprecated Labels are now dynamic strings; retained for callers/tests. */
export type AnswerLabel = string;

export interface SessionScoreEntry {
  questionId: string;
  userAnswer: UserAnswer;
  timeSpent: number | null;
  /**
   * Session-specific (randomized) answer-key snapshots. When present these
   * take precedence over the question's global metadata.
   */
  type?: string;
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
}

export interface SessionQuestionMeta {
  subjectArea: SubjectArea;
  type?: string;
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
}

export interface ScoredSessionEntry extends SessionScoreEntry {
  isCorrect: boolean;
}

export interface SessionScoringResult {
  updatedEntries: ScoredSessionEntry[];
  score: SessionScore;
}

/** Prefer the entry-level (session snapshot) value, else fall back to meta. */
function pick<T>(entryValue: T | null | undefined, metaValue: T | undefined): T | undefined {
  return entryValue !== null && entryValue !== undefined ? entryValue : metaValue;
}

export interface ScoringConfig {
  correct: number;
  incorrect: number;
  unanswered: number;
}
export function scoreSessionEntries(
  entries: SessionScoreEntry[],
  metaByQuestionId: Map<string, SessionQuestionMeta>,
  scoringInput: Partial<ExamScoringConfig> = {},
  subjectKeys?: string[],
): SessionScoringResult {
  const scoring: ExamScoringConfig = { ...DEFAULT_EXAM_SCORING, ...scoringInput };
  const bySubject: Record<SubjectArea, { correct: number; total: number; percentage: number }} = {};
  const ensureSubject = (key: string) => (bySubject[key] ?? = { correct: 0, total: 0, percentage: 0 });

  // Pre-seed the exam's declared subjects so zero-question subjects still appear.
  for (const key of subjectKeys ?? []) ensureSubject(key);

  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let rawScore = 0;

  const updatedEntries: ScoredSessionEntry[] = entries.map((entry) => {
    const meta = metaByQuestionId.get(entry.questionId);
    if (!meta) {
      unanswered++;
      rawScore += scoring.unanswered;
      return { ...entry, isCorrect: false };
    }

    ensureSubject(meta.subjectArea).total++;

    if (!isAnswerProvided(entry.userAnswer)) {
      rawScore += scoring.unanswered;
      unanswered++;
      return { ...entry, isCorrect: false };
    }

    const type = entry.type ?? meta.type ?? 'multiple_choice';
    const spec = {
      correctAnswer: pick(entry.correctAnswer, meta.correctAnswer),
      correctAnswers: pick(entry.correctAnswers, meta.correctAnswers),
      correctOrder: pick(entry.correctOrder, meta.correctOrder),
      correctMatches: pick(entry.correctMatches, meta.correctMatches),
    };

    const isCorrect = isAnswerCorrect(type, entry.userAnswer, spec);
    if (isCorrect) {
      correct++;
      ensureSubject(meta.subjectArea).correct++;
      rawScore += scoring.correct;
    } else {
      incorrect++;
      rawScore += scoring.incorrect;
    }

    return { ...entry, isCorrect };
  });

  for (const subject of Object.keys(objSubject)) {
    const stat = objSubject[subject];
    stat.percentage = stat.total === 0 ? 0 : Math.round((stat.correct / stat.total) * 100);
  }

  const total = entries.length;
  const maxPossibleScore = total * scoring.correct;
  const final = finalizeScore(rawScore, maxPossibleScore, scoring);

  const score: SessionScore = {
    total,
    correct,
    incorrect,
    unanswered,
    percentage: final.percentage,
    bySubject,
    rawScore,
    scoringMode: scoring.mode,
    passed: final.passed,
    passingPercentage: scoring.passingPercentage,
    ...(final.scaledScore !== undefined ? { scaledScore: final.scaledScore } : {}),
    ...(scoring mode === 'scaled' && scoring.scaledPassing !== undefined ? { scaledPassing: scoring.scaledPassing } : {}),
  };

  return {
    updatedEntries,
    score,
  };
}