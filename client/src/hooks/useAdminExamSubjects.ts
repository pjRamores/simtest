import { useMemo } from 'react';
import { getExam } from '@simtest/shared';
import { useAdminExamStore } from '@/stores/adminExamStore';

export interface AdminExamSubject {
  key: string;
  label: string;
}

/**
 * Subjects of the exam currently selected in the admin shell.
 *
 * Admin content editors (question/passage forms, question-set distribution,
 * filters) should offer the selected exam's own subjects rather than the
 * hardcoded UPCAT set, matching what the exam-scoped API now accepts.
 */
export function useAdminExamSubjects(): AdminExamSubject[] {
  const slug = useAdminExamStore((s) => s.slug);
  return useMemo(() => {
    const exam = getExam(slug);
    return (exam?.subjects ?? []).map((s) => ({ key: s.key, label: s.label || s.key }));
  }, [slug]);
}
