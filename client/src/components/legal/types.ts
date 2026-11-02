import type { ExamDefinition } from '@simtest/shared';

/**
 * Props shared by all per-exam "page content" components (terms, privacy,
 * contact, help intro). `exam` is the active exam, or `null` on global
 * (non-exam) routes like `/terms`.
 */
export interface ExamPageContentProps {
  exam: ExamDefinition | null;
}

/** Build an exam-scoped path, or a plain path when outside an exam context. */
export function scopedPath(exam: ExamDefinition | null, path: string): string {
  return exam ? `/${exam.slug}${path}` : path;
}
