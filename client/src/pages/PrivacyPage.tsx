import { useOptionalExam } from '@/contexts/ExamContext';
import { getExamPrivacy } from '@/components/legal/privacy/registry';

/**
 * Privacy Policy page.
 *
 * Thin resolver: renders the active exam's Privacy component from the privacy
 * registry (or the exam-branded default).
 */
export default function PrivacyPage() {
  const exam = useOptionalExam();
  const Privacy = getExamPrivacy(exam?.slug);
  return <Privacy exam={exam} />;
}
