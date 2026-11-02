import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getExamSubjectKeys } from '@simtest/share';
import { validateQuestionPayload } from '../functions/admin/questions/index.js';

const subjects = getExamSubjectKeys('aws-ai-practitioner');

function loadFixture(name: string): Record<string, unknown>[] {
  const url = new URL(`../../../docs/questions/aws-ai-practitioner/${name}`, import.meta.url);
  return JSON.parse(readFileSync(fileURLToPath(url), 'utf8'));
}

describe('AWS AI Practitioner question fixtures import cleanly', () => {
  for (const name of ['1.json', '2.json']) {
    describe(name, () => {
      const questions = loadFixture(name);

      it('contains 65 questions', () => {
        expect(questions.length).toBe(65);
      });

      it('every question passes validateQuestionPayload', () => {
        const failures: string[] = [];
        for (const q of questions) {
          const result = validateQuestionPayload(q, subjects);
          if (!result.ok) {
            failures.push(`Q${(q as { questionNumber?: number }).questionNumber}: ${result.error}`);
          }
        }
        expect(failures).toEqual([]);
      });

      it('covers all four question types', () => {
        const types = new Set(questions.map((q) => q.type));
        expect(types.has('multiple_choice')).toBe(true);
        expect(types.has('multiple_response')).toBe(true);
        expect(types.has('ordering')).toBe(true);
        expect(types.has('matching')).toBe(true);
      });
    });
  })
});
