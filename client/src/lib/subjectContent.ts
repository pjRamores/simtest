import type { ExamDefinition, ExamSubject } from '@simtest/shared';

export type SubjectContentLevel = 'subject' | 'exam' | 'generated';

export interface SubjectContent {
  /** Whether the content is subject-specific, exam-wide, or auto-generated. */
  level: SubjectContentLevel;
  objectives: string[];
  scope: string[];
}

/**
 * Resolve the objectives + scope for a subject page.
 *
 * Prefers subject-level content, then exam-level content (for exams whose
 * objectives/scope are defined once for the whole exam), and finally a neutral
 * generated fallback so a page is never empty.
 */
export function resolveSubjectContent(exam: ExamDefinition, subject: ExamSubject): SubjectContent {
  if (subject.objectives?.length || subject.scope?.length) {
    return { level: 'subject', objectives: subject.objectives ?? [], scope: subject.scope ?? [] };
  }
  if (exam.objectives?.length || exam.scope?.length) {
    return { level: 'exam', objectives: exam.objectives ?? [], scope: exam.scope ?? [] };
  }
  return {
    level: 'generated',
    objectives: [
      `Build accuracy and speed on ${subject.label} questions under timed, exam-like conditions.`,
      `Master the core ${subject.label} concepts assessed in the ${exam.fullExamName}.`,
      `Recognize recurring question patterns and avoid the most common mistakes.`,
    ],
    scope: [
      subject.description ?? `Core ${subject.label} topics for the ${exam.fullExamName}.`,
      `${subject.questions} exam-style questions per full ${exam.shortName} simulation.`,
    ],
  };
}
