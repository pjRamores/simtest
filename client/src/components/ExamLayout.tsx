import { Outlet, useParams } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { getExam, isExamComingSoon, isExamHidden } from '@simtest/shared';
import { ExamProvider, useExam } from '@/contexts/ExamContext';
import FullPageLoader from '@/components/FullPageLoader';
import ExamChrome from '@/components/exam-chrome/ExamChrome';
import ScrollToTop from '@/components/ScrollToTop';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useAuthStore } from '@/stores/authStore';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';

const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ExamComingSoonPage = lazy(() => import('@/pages/ExamComingSoonPage'));

/**
 * Layout route for `/:examSlug/*`.
 *
 * Resolves the exam from the URL slug, applies its theme via
 * {@link ExamProvider}, and renders the exam's own header/footer chrome around
 * the nested exam routes. Unknown slugs — and exams an admin has marked as not
 * visible — render a neutral 404 for non-admin visitors.
 */
export default function ExamLayout() {
  const { examSlug } = useParams<{ examSlug: string }>();
  const exam = getExam(examSlug);
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const visibility = useExamVisibilityFilter();

  // Unknown slugs, and admin-hidden exams for non-admins, render a neutral 404.
  if (!exam || (!isAdmin && isExamHidden(exam, visibility))) {
    return (
      <div className="flex min-h-screen flex-col bg-slate-50">
        <Navbar />
        <main id="main-content" role="main" tabIndex={-1} className="flex-1 focus:outline-none">
          <Suspense fallback={<FullPageLoader />}>
            <NotFoundPage />
          </Suspense>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <ExamProvider exam={exam}>
      <ScrollToTop />
      <ExamChrome />
    </ExamProvider>
  );
}

/**
 * Route guard for exam-scoped app pages (landing, dashboard, stats, practice,
 * etc.). When the active exam is marked "coming soon", non-admin visitors get
 * the {@link ExamComingSoonPage} instead of the underlying page; admins can
 * still preview. Rendered inside {@link ExamProvider} via the chrome outlet.
 */
export function ExamComingSoonGuard() {
  const exam = useExam();
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const visibility = useExamVisibilityFilter();

  if (!isAdmin && isExamComingSoon(exam, visibility)) {
    return (
      <Suspense fallback={<FullPageLoader />}>
        <ExamComingSoonPage />
      </Suspense>
    );
  }

  return <Outlet />;
}
