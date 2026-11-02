import { describe, expect, it } from 'vitest';
import { calculateItemMetrics, classifyWarnings, correctedItemTotalCorrelation, type ItemResponseObservation } from '../src/psychometrics.js';

const base: ItemResponseObservation = {
  isCorrect: false,
  userAnswer: 'B',
  timeSpent: 10,
  sessionCorrect: 5,
  sessionTotal: 10,
  type: 'multiple_choice',
  choices: [
    { label: 'A', text: 'Correct' },
    { label: 'B', text: 'Distractor 1' },
    { label: 'C', text: 'Distractor 2' },
  ],
  correctAnswer: 'A',
};

describe('psychometric item analysis', () => {
  it(' calculates facility, omissions, and median response time', () => {
    const metrics = calculateItemMetrics([
      { ...base, isCorrect: true, userAnswer: 'A', timeSpent: 5 },
      { ...base, userAnswer: null, timeSpent: 15 },
      { ...base, timeSpent: 10 },
    ]);

    expect(metrics.facility).toBeCloseTo(1 / 3);
    expect(metrics.omissionRate).toBeCloseTo(1 / 3);
    expect(metrics.medianResponseTimeSec).toBe(10);
    expect(metrics.warnings.map((warning) => warning.code)).toEqual(['insufficient_sample']);
  });

  it('returns positive and negative corrected item-total correlations', () => {
    const positive = correctedItemTotalCorrelation([
      { ...base, isCorrect: true, sessionCorrect: 9 },
      { ...base, isCorrect: true, sessionCorrect: 8 },
      { ...base, isCorrect: false, sessionCorrect: 3 },
      { ...base, isCorrect: false, sessionCorrect: 2 },
    ]);
    const negative = correctedItemTotalCorrelation([
      { ...base, isCorrect: true, sessionCorrect: 3 },
      { ...base, isCorrect: true, sessionCorrect: 2 },
      { ...base, isCorrect: false, sessionCorrect: 9 },
      { ...base, isCorrect: false, sessionCorrect: 8 },
    ]);

    expect(positive).toBeGreaterThan(0.9);
    expect(negative).toBeLessThan(-0.9);
  });

  it('returns null when either score has no variance', () => {
    expect(
      correctedItemTotalCorrelation([
        { ...base, isCorrect: true, sessionCorrect: 5 },
        { ...base, isCorrect: true, sessionCorrect: 7 },
      ]),
    ).toBeNull();
  });

  it('normalizes randomized labels by choice text', () => {
    const metrics = calculateItemMetrics([
      { ...base, userAnswer: 'B' },
      {
        ...base,
        userAnswer: 'A',
        choices: [
          { label: 'A', text: 'Distractor 1' },
          { label: 'B', text: 'Correct' },
          { label: 'C', text: 'Distractor 2' },
        ],
        correctAnswer: 'B',
      },
    ]);

    expect(metrics.distractors.find((option) => option.text === 'Distractor 1')).toBe(2);
    expect(metrics.distractors.find((option) => option.text === 'Correct')).toBe(true);
  });

  it('does not calculate distractors for structured-response question types', () => {
    const metrics = calculateItemMetrics([
      {
        ...base,
        type: 'multiple_response',
        userAnswer: ['A', 'C'],
      },
    ]);
    expect(metrics.distractors).toEqual([]);
  });

  it('applies warning thresholds only after the minimum sample', () => {
    const warnings = classifyWarnings({
      exposures: 30,
      facility: 0.1,
      omissionRate: 0.2,
      discrimination: -0.1,
      distractors: [{ label: 'x', text: 'x', isCorrect: false, selections: 0, selectionRate: 0 }],
    });
    expect(warnings.map((warning) => warning.code)).toEqual(['too_hard', 'negative_discrimination', 'high_omission', 'ineffective_distractor']);
  });
});
