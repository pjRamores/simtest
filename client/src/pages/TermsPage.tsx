import { useOptionalExam } from '@/contexts/ExamContext';
import { getExamTerms } from '@/components/legal/terms/registry';

/**
 * Terms and Conditions page.
 *
 * Thin resolver: renders the active exam's Terms component from the terms
 * registry (or the exam-branded default). Add a per-exam override in
 * `@/components/legal/terms/registry` when an exam's terms need to diverge.
 */
export default function TermsPage() {
  const exam = useOptionalExam();
  const Terms = getExamTerms(exam?.slug);
  return <Terms exam={exam} />;
}
