import { describe, expect, it } from 'vitest';
import { resolveExamScoring, SUBJECT_AREAS } from '@simtest/shared';
import { scoreSessionEntries, type SessionQuestionMeta, type SessionScoreEntry } from '../src/examScoring.js';

function makeMeta(entries: Array<[string, SessionQuestionMeta]>) {
  return new Map<string, SessionQuestionMeta>(entries);
}
describe('scoreSessionEntries', () => {
it('scores using session-specific correct answers over global fallback', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: 'B', timeSpent: 12, correctAnswer: 'B' },
    { questionId: 'q2', userAnswer: 'C', timeSpent: 7, correctAnswer: 'A' },
  ];

  const meta = makeMeta([
    ['q1', { subjectArea: 'Science', correctAnswer: 'D' }],
    ['q2', { subjectArea: 'Science', correctAnswer: 'C' }],
  ]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.score.correct).toBe(1);
  expect(result.score.incorrect).toBe(1);
  expect(result.score.unanswered).toBe(0);
  expect(result.updatedEntries.map((e) => e.isCorrect())).toEqual([true, false]);
});

it('falls back to global answer key when the session snapshot is missing', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: 'A', timeSpent: 10 },
    { questionId: 'q2', userAnswer: 'B', timeSpent: 10 },
  ];

  const meta = makeMeta([
    ['q1', { subjectArea: 'Mathematics', correctAnswer: 'A' }],
    ['q2', { subjectArea: 'Mathematics', correctAnswer: 'B' }],
  ]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.score.correct).toBe(2);
  expect(result.updatedEntries.every((e) => e.isCorrect())).toBe(true);
});

it('counts null and empty answers as unanswered', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: null, timeSpent: null },
    { questionId: 'q2', userAnswer: '', timeSpent: null },
    { questionId: 'q3', userAnswer: [], timeSpent: null },
  ];

  const meta = makeMeta([
    ['q1', { subjectArea: 'Language Proficiency', correctAnswer: 'A' }],
    ['q2', { subjectArea: 'Language Proficiency', correctAnswer: 'B' }],
    ['q3', { subjectArea: 'Language Proficiency', correctAnswer: 'C' }],
  ]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.score.correct).toBe(0);
  expect(result.score.incorrect).toBe(0);
  expect(result.score.unanswered).toBe(3);
});

it('counts a wrong single-letter answer as incorrect, not unanswered', () => {
  const entries: SessionScoreEntry[] = [{ questionId: 'q1', userAnswer: 'E', timeSpent: 5 }];
  const meta = makeMeta([['q1', { subjectArea: 'Science', correctAnswer: 'C' }]]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.score.incorrect).toBe(1);
  expect(result.score.unanswered).toBe(0);
});

it('grades multiple_response all-or-nothing regardless of order', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: ['C', 'A'], timeSpent: 5, type: 'multiple_response', correctAnswers: ['A', 'C'] },
    { questionId: 'q2', userAnswer: ['A'], timeSpent: 5, type: 'multiple_response', correctAnswers: ['A', 'C'] },
  ];
  const meta = makeMeta([
    ['q1', { subjectArea: 'Science', type: 'multiple_response' }],
    ['q2', { subjectArea: 'Science', type: 'multiple_response' }],
  ]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.updatedEntries.map((e) => e.isCorrect())).toEqual([true, false]);
});

it('grades ordering by exact sequence', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: ['A', 'B', 'C'], timeSpent: 5, type: 'ordering', correctOrder: ['A', 'B', 'C'] },
    { questionId: 'q2', userAnswer: ['B', 'A', 'C'], timeSpent: 5, type: 'ordering', correctOrder: ['A', 'B', 'C'] },
  ];
  const meta = makeMeta([
    ['q1', { subjectArea: 'Science', type: 'ordering' }],
    ['q2', { subjectArea: 'Science', type: 'ordering' }],
  ]);
  const result = scoreSessionEntries(entries, meta);
  expect(result.updatedEntries.map((e) => e.isCorrect())).toEqual([true, false]);
});

it('grades matching by exact prompt-to-choice map', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: { '1': 'A', '2': 'B' }, timeSpent: 5, type: 'matching', correctMatches: { '1': 'A', '2': 'B' } },
    { questionId: 'q2', userAnswer: { '1': 'B', '2': 'A' }, timeSpent: 5, type: 'matching', correctMatches: { '1': 'A', '2': 'B' } },
  ];
  const meta = makeMeta([
    ['q1', { subjectArea: 'Science', type: 'matching' }],
    ['q2', { subjectArea: 'Science', type: 'matching' }],
  ]);
  const result = scoreSessionEntries(entries, meta);
  expect(result.updatedEntries.map((e) => e.isCorrect())).toEqual([true, false]);
});
it('treats missing question metadata as unanswered', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: 'A', timeSpent: 2 },
    { questionId: 'q2', userAnswer: 'B', timeSpent: 2 },
  ];

  const meta = makeMeta([['q1', { subjectArea: 'Science', correctAnswer: 'A' }]]);

  const result = scoreSessionEntries(entries, meta);
  expect(result.score.correct).toBe(1);
  expect(result.score.unanswered).toBe(1);
  expect(result.updatedEntries[1].isCorrect).toBe(false);
});

it('computes per-subject breakdown and rounded percentages', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: 'A', timeSpent: 5 },
    { questionId: 'q2', userAnswer: 'B', timeSpent: 5 },
    { questionId: 'q3', userAnswer: 'C', timeSpent: 5 },
    { questionId: 'q4', userAnswer: 'D', timeSpent: 5 },
    { questionId: 'q5', userAnswer: 'A', timeSpent: 5 },
  ];

  const meta = makeMeta([
    ['q1', { subjectArea: 'Language Proficiency', correctAnswer: 'A' }],
    ['q2', { subjectArea: 'Language Proficiency', correctAnswer: 'A' }],
    ['q3', { subjectArea: 'Mathematics', correctAnswer: 'C' }],
    ['q4', { subjectArea: 'Mathematics', correctAnswer: 'A' }],
    ['q5', { subjectArea: 'Science', correctAnswer: 'A' }],
  ]);

  // Production always passes the exam's subject keys so zero-question
  // subjects still appear in the breakdown.
  const result = scoreSessionEntries(entries, meta, undefined, [...SUBJECT_AREAS]);

  expect(result.score.total).toBe(5);
  expect(result.score.correct).toBe(3);
  expect(result.score.percentage).toBe(50);
  expect(result.score.bySubject['Language Proficiency']).toEqual({
    correct: 1,
    total: 2,
    percentage: 50,
  });
  expect(result.score.bySubject.Mathematics).toEqual({
    correct: 1,
    total: 2,
    percentage: 50,
  });
  expect(result.score.bySubject.Science).toEqual({
    correct: 1,
    total: 1,
    percentage: 100,
  });
  expect(result.score.bySubject['Reading Comprehension']).toEqual({
    correct: 0,
    total: 0,
    percentage: 0,
  });
});

it('handles empty sessions', () => {
  const result = scoreSessionEntries([], makeMeta([]));
  expect(result.updatedEntries).toEqual([]);
  expect(result.score.total).toBe(0);
  expect(result.score.percentage).toBe(0);
  expect(result.score.correct).toBe(0);
  expect(result.score.unanswered).toBe(0);
  expect(result.score.incorrect).toBe(0);
});

it('derives pass/fail from a percentage passing threshold', () => {
  const entries: SessionScoreEntry[] = [
    { questionId: 'q1', userAnswer: 'A', timeSpent: 1, correctAnswer: 'A' },
    { questionId: 'q2', userAnswer: 'A', timeSpent: 1, correctAnswer: 'A' },
    { questionId: 'q3', userAnswer: 'A', timeSpent: 1, correctAnswer: 'A' },
    { questionId: 'q4', userAnswer: 'B', timeSpent: 1, correctAnswer: 'A' },
  ];
  const meta = makeMeta([
    ['q1', { subjectArea: 'Science', correctAnswer: 'A' }],
    ['q2', { subjectArea: 'Science', correctAnswer: 'A' }],
    ['q3', { subjectArea: 'Science', correctAnswer: 'A' }],
    ['q4', { subjectArea: 'Science', correctAnswer: 'A' }],
  ]);

  const pass = scoreSessionEntries(entries, meta, {
    incorrect: 0,
    mode: 'percentage',
    passingPercentage: 70,
  });
  expect(pass.score.percentage).toBe(75);
  expect(pass.score.passed).toBe(true);

  const fail = scoreSessionEntries(entries, meta, {
    incorrect: 0,
    mode: 'percentage',
    passingPercentage: 80,
  });
  expect(fail.score.passed).toBe(false);
});
it('maps to a scaled score and judges against scaledPassing', () => {
  const entries: SessionScoreEntry[] = Array.from({ length: 10 }, (_, i) => ({
    questionId: `q${i}`,
    userAnswer: i < 8 ? 'A' : 'B',
    timeSpent: 1,
    correctAnswer: 'A',
  }));
  const meta = makeMeta(entries.map((e) => [e.questionId, { subjectArea: 'Science', correctAnswer: 'A' }]));

  const result = scoreSessionEntries(entries, meta, {
    incorrect: 0,
    mode: 'scaled',
    scaledMin: 100,
    scaledMax: 1000,
    scaledPassing: 700,
  });
  // 80% → 100 + 900 * 0.8 = 820.
  expect(result.score.percentage).toBe(80);
  expect(result.score.scaledScore).toBe(820);
  expect(result.score.passed).toBe(true);
  expect(result.score.scoringMode).toBe('scaled');
});
});
describe('resolveExamScoring', () => {
  it('applies category over global and per-exam over category', () => {
    const mapping = {
      default: { correct: 1, incorrect: -0.25, mode: 'percentage' as const, passingPercentage: 60 },
      byCategory: { professional_certification: { mode: 'scaled' as const, incorrect: 0, scaledPassing: 700 } },
      bySlug: { 'aws-ai-practitioner': { scaledPassing: 750 } },
    };

    const cert = resolveExamScoring({
      mapping,
      slug: 'aws-ccp',
      category: 'professional_certification',
    });
    expect(cert.mode).toBe('scaled');
    expect(cert.incorrect).toBe(0);
    expect(cert.scaledPassing).toBe(700);

    const overridden = resolveExamScoring({
      mapping,
      slug: 'aws-ai-practitioner',
      category: 'professional_certification',
    });
    expect(overridden.scaledPassing).toBe(750);
  });

  it("seeds passingPercentage from the exam's examConfig when unset", () => {
    const cfg = resolveExamScoring({ mapping: {}, slug: 'upcat', category: 'college_admission', examPassingPercentage: 55 });
    expect(cfg.passingPercentage).toBe(55);
  });
});
