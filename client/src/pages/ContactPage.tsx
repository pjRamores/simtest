import { useOptionalExam } from '@/contexts/ExamContext';
import { getExamContact } from '@/components/legal/contact/registry';

/**
 * Contact page.
 *
 * Thin resolver: renders the active exam's Contact component from the contact
 * registry (or the exam-branded default).
 */
export default function ContactPage() {
  const exam = useOptionalExam();
  const Contact = getExamContact(exam?.slug);
  return <Contact exam={exam} />;
}
