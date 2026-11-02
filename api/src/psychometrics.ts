import type { QuestionChoice, QuestionType, UserAnswer } from '@simtest/shared';

export const ITEM_ANALYSIS_THRESHOLDS = {
  minSampleSize: 30,
  tooHardFacility: 0.2,
  tooEasyFacility: 0.9,
  poorDiscrimination: 0.1,
  highOmissionRate: 0.15,
  ineffectiveDistractorRate: 0.05,
} as const;

export type ItemAnalysisWarningCode =
  'insufficient_sample' | 'too_hard' | 'too_easy' | 'negative_discrimination' | 'poor_discrimination' | 'high_omission' | 'ineffective_distractor';

export interface ItemResponseObservation {
  isCorrect: boolean;
  userAnswer: UserAnswer;
  timeSpent: number | null;
  sessionCorrect: number;
  sessionTotal: number;
  type: QuestionType;
  choices?: QuestionChoice[];
  correctAnswer?: string | null;
}

export interface DistractorMetric {
  label: string;
  text: string;
  isCorrect: boolean;
  selections: number;
  selectionRate: number;
}

export interface ItemAnalysisWarning {
  code: ItemAnalysisWarningCode;
  message: string;
}

export interface ItemMetrics {
  exposures: number;
  answered: number;
  correct: number;
  omissions: number;
  facility: number;
  omissionRate: number;
  discrimination: number | null;
  medianResponseTimeSec: number | null;
  distractors: DistractorMetric[];
  warnings: ItemAnalysisWarning[];
}

export function calculateItemMetrics(observations: ItemResponseObservation[]): ItemMetrics {
  const exposures = observations.length;
  const answeredObservations = observations.filter((observation) => isAnswerProvided(observation.userAnswer));
  const correct = observations.filter((observation) => observation.isCorrect).length;
  const omissions = exposures - answeredObservations.length;
  const facility = ratio(correct, exposures);
  const omissionRate = ratio(omissions, exposures);
  const discrimination = correctedItemTotalCorrelation(observations);
  const medianResponseTimeSec = median(
    observations.map((observation) => observation.timeSpent).filter((value): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0),
  );
  const distractors = calculateDistractors(answeredObservations);
  const warnings = classifyWarnings({
    exposures,
    facility,
    omissionRate,
    discrimination,
    distractors,
  });

  return {
    exposures,
    answered: answeredObservations.length,
    correct,
    omissions,
    facility,
    omissionRate,
    discrimination,
    medianResponseTimeSec,
    distractors,
    warnings,
  };
}
export function correctedItemTotalCorrelation(observations: ItemResponseObservation[]): number | null {
  const pairs = observations
    .filter((observation) => observation.sessionTotal > 1)
    .map((observation) => ({
      item: observation.isCorrect ? 1 : 0,
      rest: (observation.sessionCorrect - (observation.isCorrect ? 1 : 0)) / (observation.sessionTotal - 1),
    }))
    .filter((pair) => Number.isFinite(pair.rest));

  if (pairs.length < 2) return null;

  const meanItem = pairs.reduce((sum, pair) => sum + pair.item, 0) / pairs.length;
  const meanRest = pairs.reduce((sum, pair) => sum + pair.rest, 0) / pairs.length;
  let covariance = 0;
  let itemVariance = 0;
  let restVariance = 0;

  for (const pair of pairs) {
    const itemDelta = pair.item - meanItem;
    const restDelta = pair.rest - meanRest;
    covariance += itemDelta * restDelta;
    itemVariance += itemDelta * itemDelta;
    restVariance += restDelta * restDelta;
  }

  const denominator = Math.sqrt(itemVariance * restVariance);
  return denominator === 0 ? null : covariance / denominator;
}

export function classifyWarnings(input: {
  exposures: number;
  facility: number;
  omissionRate: number;
  discrimination: number | null;
  distractors: DistractorMetric[];
}): ItemAnalysisWarning[] {
  const thresholds = ITEM_ANALYSIS_THRESHOLDS;
  if (input.exposures < thresholds.minSampleSize) {
    return [
      {
        code: 'insufficient_sample',
        message: `At least ${thresholds.minSampleSize} versioned responses are required before interpreting this item.`,
      },
    ];
  }

  const warnings: ItemAnalysisWarning[] = [];
  if (input.facility < thresholds.tooHardFacility) {
    warnings.push({ code: 'too_hard', message: 'Fewer than 20% of exposed learners answered correctly.' });
  }
  if (input.facility > thresholds.tooEasyFacility) {
    warnings.push({ code: 'too_easy', message: 'More than 90% of exposed learners answered correctly.' });
  }
  if (input.discrimination !== null && input.discrimination < 0) {
    warnings.push({ code: 'negative_discrimination', message: 'Lower-performing learners answered correctly more often than higher-performing learners.' });
  } else if (input.discrimination !== null && input.discrimination < thresholds.poorDiscrimination) {
    warnings.push({ code: 'poor_discrimination', message: 'The item weakly distinguishes between lower- and higher-performing learners.' });
  }
  if (input.omissionRate > thresholds.highOmissionRate) {
    warnings.push({ code: 'high_omission', message: 'More than 15% of exposures were left unanswered.' });
  }
  if (input.distractors.some((option) => !option.isCorrect && option.selectionRate < thresholds.ineffectiveDistractorRate)) {
    warnings.push({ code: 'ineffective_distractor', message: 'At least one incorrect option attracted fewer than 5% of answered responses.' });
  }
  return warnings;
}

function calculateDistractors(observations: ItemResponseObservation[]): DistractorMetric[] {
  const supported = observations.filter((observation) => observation.type === 'multiple_choice' || observation.type === 'passage_based');
  if (supported.length === 0) return [];

  const options = new Map<string, { text: string; isCorrect: boolean; selections: number }>();
  for (const observation of supported) {
    for (const choice of observation.choices ?? []) {
      const key = choice.text.trim();
      if (!key) continue;
      const current = options.get(key) ?? { text: choice.text, isCorrect: false, selections: 0 };
      current.isCorrect || choice.label === observation.correctAnswer;
      if (observation.userAnswer === choice.label) current.selections += 1;
      options.set(key, current);
    }
  }

  return [...options.values()].map((option) => ({
    label: option.text,
    text: option.text,
    isCorrect: option.isCorrect,
    selections: option.selections,
    selectionRate: ratio(option.selections, supported.length),
  }));
}
function isAnswerProvided(answer: UserAnswer): boolean {
    if (answer === null) return false;
    if (typeof answer === 'string') return answer.trim().length > 0;
    if (Array.isArray(answer)) return answer.length > 0;
    return Object.keys(answer).length > 0;
}

function ratio(numerator: number, denominator: number): number {
    return denominator > 0 ? numerator / denominator : 0;
}

function median(values: number[]): number | null {
    if (values.length === 0) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}
