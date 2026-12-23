import { useCallback } from 'react';
import { getSubjectMeta } from '@simtest/shared';
import { useOptionalExam } from '@/contexts/ExamContext';

export interface SubjectMeta {
  label: string;
  icon: string;
  color: string;
}

/**
 * Returns a resolver mapping a subject key to its display metadata using the
 * ACTIVE exam's own subject definitions (icon / label / color), falling back to
 * the legacy UPCAT `getSubjectMeta` map for unknown subjects.
 *
 * This ensures every exam's subjects render their own distinct icons (e.g.
 * QCSHS "English" 📖 vs "Aptitude" ⚙) instead of the generic 📓 default that
 * `getSubjectMeta` returns for any non-UPCAT subject.
 */
export function useSubjectMeta(): (key: string) => SubjectMeta {
  const exam = useOptionalExam();
  return useCallback(
    (key: string): SubjectMeta => {
      const fallback = getSubjectMeta(key);
      const subject = exam?.subjects.find((s) => s.key === key);
      if (!subject) return fallback;
      return {
        label: subject.label || fallback.label,
        icon: subject.icon || fallback.icon,
        color: subject.color || fallback.color,
      };
    },
    [exam],
  );
}
