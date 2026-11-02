import { Outlet } from 'react-router-dom';
import ConsentBanner from '@/components/ConsentBanner';
import PageHelp from '@/components/help/PageHelp';
import SystemStatusBanner from '@/components/SystemStatusBanner';

/**
 * Bare layout for the hub landing page (`/`).
 *
 * Intentionally renders NO header (Navbar) or footer — the hub landing owns
 * its full-page presentation. Shared, non-chrome concerns (system status,
 * consent, and help widgets) are still mounted.
 *
 * The onboarding tour is deliberately NOT mounted here: the hub is
 * exam-agnostic, and onboarding flows are exam-scoped content that only make
 * sense inside an exam's themed tree.
 */
export default function LandingLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SystemStatusBanner />
      <main id="main-content" role="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <ConsentBanner />
      <PageHelp />
    </div>
  );
}
