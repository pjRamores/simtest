import { Link } from 'react-router-dom';
import { useExam } from '@/contexts/ExamContext';
import SEOHead from '@/components/Seo';

/**
 * Shown when a non-admin visits an exam whose slug or category has been
 * disabled by an admin. Rendered inside the exam's ExamProvider so it inherits
 * the exam theme.
 */
export default function ExamComingSoonPage() {
  const exam = useExam();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-primary-50 via-white to-white px-4 text-center">
      <SEOHead title={`${exam.shortName} — Coming soon`} description={`${exam.name} is not available yet. Check back soon.`} noindex bareTitle />
      <span className="inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700">
        <span className="h-2 w-2 rounded-full bg-primary-500" />
        Coming soon
      </span>
      <h1 className="mt-5 max-w-2xl text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">{exam.name} isn&apos;t available yet</h1>
      <p className="mx-auto mt-4 max-w-xl text-gray-600">Practice for the {exam.fullExamName} is coming soon. In the meantime, explore the other exams available on the hub.</p>
      <Link to="/" className="btn-primary mt-8 !px-6 !py-3 text-base">
        Browse all exams
      </Link>
    </div>
  );
}
