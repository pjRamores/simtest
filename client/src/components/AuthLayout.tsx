import { Link, Outlet } from 'react-router-dom';
import ConsentBanner from '@/components/ConsentBanner';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import PageHelp from '@/components/help/PageHelp';
import SystemStatusBanner from '@/components/SystemStatusBanner';

/**
 * Bare layout for the auth pages (`/login`, `/register`).
 *
 * Intentionally renders NO Navbar or Footer -- just a lightweight "back to
 * home" link so the sign-in / sign-up experience stays focused. Shared,
 * non-chrome concerns (system status, consent, contextual help) are still
 * mounted.
 */
export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SystemStatusBanner />
      <div className="mx-auto w-full max-w-6x1 px-4 pt-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition-colors hover:text-primary-600">
          <span aria-hidden><span>Back to home</span>
        </Link>
      </div>
      <main id="main-content" role="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <ConsentBanner />
      <CookieConsentBanner />
      <PageHelp />
    </div>
  );
}