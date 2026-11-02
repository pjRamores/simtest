import { Outlet, useLocation } from 'react-router-dom';
import { useExam } from '@/contexts/ExamContext';
import AnnouncementBanner from '@/components/AnnouncementBanner';
import SetPasswordHint from '@/components/SetPasswordHint';
import ConsentBanner from '@/components/ConsentBanner';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import PageHelp from '@/components/help/PageHelp';
import HelpFab from '@/components/help/HelpFab';
import OnboardingTour from '@/components/help/OnboardingTour';
import SystemStatusBanner from '@/components/SystemStatusBanner';
import { resolveExamChrome } from './registry';

/**
 * Exam-scoped chrome. Renders the active exam's own header and footer around
 * the nested exam routes, plus the shared app banners. The exam-taking page
 * (`/:examSlug/exam/:sessionId`) is rendered distraction-free (no header /
 * footer), matching the previous behavior.
 */
export default function ExamChrome() {
  const exam = useExam();
  const location = useLocation();
  const { Header, Footer } = resolveExamChrome(exam.slug);

  const isExamTaking = new RegExp(`^/${exam.slug}/exam/[^/]+$`).test(location.pathname);

  if (isExamTaking) {
    return (
      <div className="min-h-screen bg-slate-50">
        <SystemStatusBanner />
        <main id="main-content" tabIndex={-1}>
          <Outlet />
        </main>
        <PageHelp />
        <OnboardingTour />
        <HelpFab />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <SetPasswordHint />
      <AnnouncementBanner />
      <SystemStatusBanner />
      <main id="main-content" role="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <ConsentBanner />
      <CookieConsentBanner />
      <PageHelp />
      <OnboardingTour />
      <HelpFab />
    </div>
  );
}
