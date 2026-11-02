import { describe, expect, it } from 'vitest';
import { randomizeChoicesForSession } from '../src/examHelpers.js';
import type { QuestionChoice } from '@simtest/shared';

const baseChoices: QuestionChoice[] = [
  { label: 'A', text: 'Choice A' },
  { label: 'B', text: 'Choice B' },
  { label: 'C', text: 'Choice C' },
  { label: 'D', text: 'Choice D' },
];

function withStubbedRandom(values: number[], run: () => void) {
  const originalRandom = Math.random;
  let idx = 0;
  Math.random = () => {
    const value = values[idx] ?? values[values.length - 1] ?? 0;
    idx++;
    return value;
  };
  try {
    run();
  } finally {
    Math.random = originalRandom;
  }
}
describe('randomizeChoicesForSession', () => {
  it('relabels shuffled choices and remaps correct answer', () => {
    withStubbedRandom([0, 0, 0], () => {
      const result = randomizeChoicesForSession(baseChoices, 'D');

      expect(result.choices.map((c) => c.text)).toEqual(['Choice B', 'Choice C', 'Choice D', 'Choice A']);
      expect(result.choices.map((c) => c.label)).toEqual(['A', 'B', 'C', 'D']);
      expect(result.correctAnswer).toBe('C');
    });
  });

  it('preserves all choice texts exactly once', () => {
    const result = randomizeChoicesForSession(baseChoices, 'B');
    expect(new Set(result.choices.map((c) => c.text))).toEqual(new Set(baseChoices.map((c) => c.text)));
  });

  it('handles duplicate choice text values without losing correct mapping', () => {
    const duplicateTextChoices: QuestionChoice[] = [
      { label: 'A', text: 'Same' },
      { label: 'B', text: 'Same' },
      { label: 'C', text: 'Other' },
      { label: 'D', text: 'Another' },
    ];

    withStubbedRandom([0, 0, 0], () => {
      const result = randomizeChoicesForSession(duplicateTextChoices, 'A');
      expect(result.choices.find((c) => c.label === result.correctAnswer)?.text).toBe('Same');
      expect(result.correctAnswer).toBe('D');
    });
  });

  it('normalizes duplicate labels by keeping first occurrence', () => {
    const malformed = [
      { label: 'A', text: 'First A' },
      { label: 'A', text: 'Second A' },
      { label: 'B', text: 'B' },
      { label: 'C', text: 'C' },
      { label: 'D', text: 'D' },
    ] as QuestionChoice[];

    const result = randomizeChoicesForSession(malformed, 'A');
    expect(result.choices.some((c) => c.text === 'Second A')).toBe(false);
    expect(result.choices.length).toBe(4);
  });

  it('falls back to first normalized label if original correct answer is missing', () => {
    const missingA = [
      { label: 'B', text: 'B' },
      { label: 'C', text: 'C' },
      { label: 'D', text: 'D' },
    ] as QuestionChoice[];

    withStubbedRandom([0, 0], () => {
      const result = randomizeChoicesForSession(missingA, 'A');
      expect(['A', 'B', 'C', 'D']).toContain(result.correctAnswer);
      expect(result.choices.length).toBe(3);
      expect(result.choices.find((c) => c.label === result.correctAnswer)?.text).toBe('B');
    });
  });

  it('returns empty choices safely when source choices are empty', () => {
    const result = randomizeChoicesForSession([], 'A');
    expect(result.choices).toEqual([]);
    expect(result.correctAnswer).toBe('A');
  });

  it('supports malformed source labels by relabeling first four textual choices', () => {
    const malformed = [
      { label: 'A', text: 'One' },
      { label: 'A', text: 'Two' },
      { label: 'A', text: 'Three' },
      { label: 'A', text: 'Four' },
      { label: 'A', text: 'Five' },
    ] as QuestionChoice[];

    const result = randomizeChoicesForSession(malformed, 'D');
    expect(result.choices.length).toBe(4);
    expect(result.choices.map((c) => c.label)).toEqual(['A', 'B', 'C', 'D']);
    expect(new Set(result.choices.map((c) => c.text))).toEqual(new Set(['One', 'Two', 'Three', 'Four']));
  });
});
