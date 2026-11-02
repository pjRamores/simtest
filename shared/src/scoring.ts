/**
 * Exam scoring configuration.
 *
 * Mirrors the exam-template mapping pattern: a global default that can be
 * overridden per category and per exam slug. Both the API (scoring on submit)
 * and the client (results display) share this resolution logic.
 */

export type ScoringMode = 'raw' | 'percentage' | 'scaled';

export interface ExamScoringConfig {
  /** Points awarded per correct answer. */
  correct: number;
  /** Points applied per incorrect answer (0 or negative). */
  incorrect: number;
  /** Points applied per unanswered item. */
  unanswered: number;
  /** How the final score is presented. */
  mode: ScoringMode;
  /** Passing threshold as a percentage (0-100) for raw/percentage modes. */
  passingPercentage: number;
  /** Scaled-score floor (mode === "scaled"), e.g. 100. */
  scaledMin?: number;
  /** Scaled-score ceiling (mode === "scaled"), e.g. 1000. */
  scaledMax?: number;
  /** Minimum scaled score to pass (mode === "scaled"), e.g. 700. */
  scaledPassing?: number;
}

export const DEFAULT_EXAM_SCORING: ExamScoringConfig = {
  correct: 1,
  incorrect: -0.25,
  unanswered: 0,
  mode: 'percentage',
  passingPercentage: 60,
};

/** Admin-assigned scoring overrides, persisted under `PlatformSettings`**. */

export interface ExamScoringMapping {
  /** Global default; falls back to {@link DEFAULT_EXAM_SCORING}. */
  default?: Partial<ExamScoringConfig>;
  /** Per-category override (keyed by ExamCategory). */
  byCategory?: Record<string, Partial<ExamScoringConfig>>;
  /** Per-exam override (keyed by exam slug). Highest precedence. */
  bySlug?: Record<string, Partial<ExamScoringConfig>>;
}

function mergeScoring(base: ExamScoringConfig, ...overrides: Array<Partial<ExamScoringConfig> | undefined>): ExamScoringConfig {
  let out: ExamScoringConfig = { ...base };
  for (const o of overrides) {
    if (o) out = { ...out, ...o };
  }
  return out;
}

/**
 * Resolve the effective scoring config for an exam. Precedence:
 * per-slug override -> per-category override -> global default ->
 * {@link DEFAULT_EXAM_SCORING}. When no passing threshold is set anywhere,
 * `examPassingPercentage` (the exam's own examConfig) seeds it.
 */
export function resolveExamScoring(input: {
  mapping?: ExamScoringMapping | null;
  slug?: string | null;
  category?: string | null;
  examPassingPercentage?: number | null;
}): ExamScoringConfig {
  const { mapping, slug, category, examPassingPercentage } = input;
  const base: ExamScoringConfig = {
    ...DEFAULT_EXAM_SCORING,
    ...(typeof examPassingPercentage === 'number' ? { passingPercentage: examPassingPercentage } : {}),
  };
  return mergeScoring(base, mapping?.default, category ? mapping?.byCategory?.[category] : undefined, slug ? mapping?.bySlug?.[slug] : undefined);
}

export interface FinalizedScore {
  percentage: number;
  scaledScore?: number;
  passed: boolean;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/**
 * Derive the presented score from a raw point total. Scaled scores use a
 * linear map from percentage onto [scaledMin, scaledMax]; passing is judged
 * against `scaledPassing` in scaled mode, else `passingPercentage`.
 */
export function finalizeScore(rawScore: number, maxRawScore: number, cfg: ExamScoringConfig): FinalizedScore {
  const percentage = maxRawScore <= 0 ? 0 : Math.max(0, Math.round((rawScore / maxRawScore) * 100));

  if (cfg.mode === 'scaled') {
    const min = cfg.scaledMin ?? 100;
    const max = cfg.scaledMax ?? 1000;
    const passAt = cfg.scaledPassing ?? Math.round(min + (max - min) * 0.7);
    const scaledScore = Math.round(clamp(min + ((max - min) * percentage) / 100, min, max));
    return { percentage, scaledScore, passed: scaledScore >= passAt };
  }

  return { percentage, passed: percentage >= cfg.passingPercentage };
}
