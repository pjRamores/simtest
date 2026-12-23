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
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-4 pt-6 pb-2">
        <Link
          to="/"
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-primary-700 transition-colors"
        >
          Sim<span className="text-primary-600">Test</span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-4 w-4" aria-hidden="true">
            <path d="M12.5 15 7.5 10l5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Back to home</span>
        </Link>
      </header>
      <main id="main-content" role="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <ConsentBanner />
      <CookieConsentBanner />
      <PageHelp />
    </div>
  );
}
