/**
 * Shared answer-correctness logic for every question type.
 *
 * Both the API (scoring on submit / review) and the client (review display)
 * import these helpers so grading is defined in exactly one place.
 *
 * Answer shapes (see {@link UserAnswer}):
 * - `multiple_choice` / `passage_based`: a single choice label, e.g. `"B"`.
 * - `multiple_response`: array of selected labels, e.g. `["A", "C"]`.
 * - `ordering`: ordered array of labels, e.g. `["C", "A", "B"]`.
 * - `matching`: map of prompt key → choice label, e.g. `{ "1": "A", "2": "C" }`.
 *
 * `multiple_response`, `ordering`, and `matching` are graded all-or-nothing:
 * the response must match the answer key exactly to earn credit.
 */
import type { QuestionType, UserAnswer } from './types.js';

export interface CorrectAnswerSpec {
  correctAnswer?: string | null;
  correctAnswers?: string[];
  correctOrder?: string[];
  correctMatches?: Record<string, string>;
}

/** True when the user actually supplied an answer (non-empty for its shape). */
export function isAnswerProvided(answer: UserAnswer): boolean {
  if (answer === null || answer === undefined) return false;
  if (typeof answer === 'string') return answer.trim().length > 0;
  if (Array.isArray(answer)) return answer.length > 0;
  if (typeof answer === 'object') return Object.keys(answer).length > 0;
  return false;
}

/** Grade a single answer for its question type against the answer key. */
export function isAnswerCorrect(type: QuestionType | string, answer: UserAnswer, spec: CorrectAnswerSpec): boolean {
  if (!isAnswerProvided(answer)) return false;

  switch (type) {
    case 'multiple_response': {
      if (!Array.isArray(answer)) return false;
      const correct = (spec.correctAnswers ?? []).map((l) => String(l));
      const selected = [...new Set(answer.map((l) => String(l)))];
      if (selected.length !== correct.length) return false;
      const correctSet = new Set(correct);
      return selected.every((l) => correctSet.has(l));
    }
    case 'ordering': {
      if (!Array.isArray(answer)) return false;
      const correct = spec.correctOrder ?? [];
      if (answer.length !== correct.length) return false;
      return correct.every((label, i) => String(answer[i]) === String(label));
    }
    case 'matching': {
      if (typeof answer !== 'object' || Array.isArray(answer)) return false;
      const correct = spec.correctMatches ?? {};
      const keys = Object.keys(correct);
      const answerObj = answer as Record<string, string>;
      if (Object.keys(answerObj).length !== keys.length) return false;
      return keys.every((k) => String(answerObj[k]) === String(correct[k]));
    }
    case 'multiple_choice':
    case 'passage_based':
    default: {
      if (typeof answer !== 'string') return false;
      return spec.correctAnswer != null && answer === spec.correctAnswer;
    }
  }
}
