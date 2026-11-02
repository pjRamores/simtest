import { Suspense } from 'react';
import { useExam } from '@/contexts/ExamContext';
import { useResolvedExamTemplateId } from '@/stores/publicSettingsStore';
import { getExamTemplate } from '@/templates/examTemplates';
import Spinner from '@/components/Spinner';

/**
 * Resolves the exam's assigned template and renders its exam-taking page or its
 * review page. Used as the route element for `:examSlug/exam/:sessionId` and
 * `:examSlug/review/:sessionId`, replacing the hard-coded page components so the
 * layout can be swapped per exam via Admin □ Exam Catalog.
 */
export default function ExamTemplateRoute({ slot }: { slot: 'exam' | 'review' }) {
  const exam = useExam();
  const templateId = useResolvedExamTemplateId(exam.slug, exam.category);
  const template = getExamTemplate(templateId);
  const Component = slot === 'review' ? template.Review : template.Exam;

  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-20">
          <Spinner />
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}
