import { Link, useLocation } from 'react-router-dom';
import type { ExamChromeConfig, ExamChromeFooterColumn } from '@simtest/shared';
import { isExamComingSoon } from '@simtest/shared';
import { useAuthStore } from '@/stores/authStore';
import { useExam, useExamPath } from '@/contexts/ExamContext';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';

/* ^---------------------------------------------------------------\
 * Base exam-scoped footer.
 * ^---------------------------------------------------------------\
 * Rendered only inside an ExamProvider (via each exam's own footer module).
 * Brand, subjects, tagline, and disclaimer derive from the active exam and may
 * be overridden by the exam's optional `chrome` config, giving every exam an
 * independent, themed footer built on one shared structure.
 * ^--------------------------------------------------------------- */

export interface BaseExamFooterProps {
  /** Per-exam overrides; falls back to values derived from the exam. */
  config?: ExamChromeConfig;
}
export default function BaseExamFooter({ config }: BaseExamFooterProps) {
  const year = new Date().getFullYear();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const exam = useExam();
  const comingSoon = isExamComingSoon(exam, useExamVisibilityFilter());
  const cfg = config ?? exam.chrome;
  const base = `/${exam.slug}`;
  const homePath = base;
  const xp = useExamPath();
  // Hide the practice CTA banner while already in a practice flow.
  const onPracticePage = useLocation().pathname.startsWith(xp('/practice'));

  const brandName = exam.name;
  const brandGlyph = cfg?.brandGlyph ?? '';
  const tagline =
    cfg?.footerTagline ?? `
    A modern practice platform for the ${exam.shortName}. Realistic exams, instant scoring, and analytics — built to help learners walk into exam day prepared.`;
  const disclaimer = cfg?.footerDisclaimer ?? `
  Not affiliated with, endorsed by, or connected to ${exam.fullExamName} or its administering body.`;
  const madeInText = cfg?.madeInText ?? 'for learners worldwide';
  const extraColumns: ExamChromeFooterColumn[] = cfg?.footerColumns ?? [];
  const [primaryExtraColumn, ...remainingExtraColumns] = extraColumns;
  return (
    <footer role="contentinfo" className="mt-auto bg-slate-900 text-slate-300">
      {!comingSoon && !onPracticePage && (
        <section className="bg-gradient-to-r from-primary-700 to-primary-900 text-white">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-10 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold sm:text-2xl">Ready to raise your {exam.shortName} score?</h2>
              <p className="mt-1 text-sm text-primary-100">Take a full-length, timed simulation and see exactly where you stand.</p>
            </div>
            <Link to={xp('/practice')} className="shrink-0 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-primary-800 shadow-sm transition hover:bg-primary-50">
              Start practicing
            </Link>
          </div>
        </section>
      )}
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: brand + tagline + disclaimer */}
          <div>
            <Link to={homePath} className="inline-flex items-center gap-2 text-lg font-bold text-white">
              <span className="text-2xl">{brandGlyph}</span>
              {brandName}
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{tagline}</p>
            <p className="mt-4 rounded-md border border-slate-700/60 bg-slate-800/60 p-3 text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">Disclaimer:</strong> {disclaimer}
            </p>
          </div>

          {/* Column 2: quick links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">Quick Links</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <FooterLink to={homePath}>Home</FooterLink>
              <FooterLink to={xp('/practice')}>Practice Test</FooterLink>
              <FooterLink to={xp('/leaderboard')}>Leaderboard</FooterLink>
              <FooterLink to="/blog">Blog</FooterLink>
              {isAuthenticated && (
                <>
                  <FooterLink to={xp('/dashboard')}>Dashboard</FooterLink>
                  <FooterLink to={xp('/stats')}>My Statistics</FooterLink>
                </>
              )}
              <FooterLink to={`${base}/terms`}>Terms and Conditions</FooterLink>
              <FooterLink to={`${base}/privacy`}>Privacy Policy</FooterLink>
              <FooterLink to={`${base}/contact`}>Contact</FooterLink>
            </ul>
          </div>

          {/* Column 3: exam subjects */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">
              {exam.shortName} {exam.subjectNoun?.plural ?? 'Subjects'}
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {exam.subjects.map((s) => (
                <FooterLink key={s.key} to={`/${exam.slug}/subjects/${s.slug}`}>
                  {s.label}
                </FooterLink>
              ))}
            </ul>
          </div>

          {/* Column 4: support (or first extra column if provided) */}
          {primaryExtraColumn ? (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">{primaryExtraColumn.heading}</h3>
              <ul className="mt-4 space-y-2 text-sm">
                {primaryExtraColumn.links.map((l) => (
                  <FooterLink key={`${l.label}-${l.to}`} to={resolveFooterTo(l.to, base)}>
                    {l.label}
                  </FooterLink>
                ))}
              </ul>
            </div>
          ) : (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">Support</h3>
              <p className="mt-4 text-sm text-slate-400">
                Have feedback or questions? Reach out using the{' '}
                <Link to={`${base}/contact`} className="text-primary-300 hover:text-primary-200">
                  contact form
                </Link>
              </p>
            </div>
          )}
        </div>
        {/* Any remaining extra columns */}
        {remainingExtraColumns.length > 0 && (
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {remainingExtraColumns.map((col) => (
              <div key={col.heading}>
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">{col.heading}</h3>
                <ul className="mt-4 space-y-2 text-sm">
                  {col.links.map((l) => (
                    <FooterLink key={`${l.label}-${l.to}`} to={resolveFooterTo(l.to, base)}>
                      {l.label}
                    </FooterLink>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <hr className="my-8 border-slate-800" />

      <div className="flex flex-col items-center justify-between gap-3 text-xs text-slate-400 sm:flex-row">
        <p>
          © {year} {brandName}. All rights reserved.
        </p>
        <p className="flex items-center gap-1">
          Made with{' '}
          <span aria-hidden className="text-primary-400">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </span>{' '}
          {madeInText}
        </p>
      </div>
    </footer>
  );
}
/**
 * Resolve a config footer link: absolute global paths pass through; others are exam-scoped. */
function resolveFooterTo(to: string, base: string): string {
  if (to.startsWith('#')) return `${base}${to}`;
  // Treat known global roots as absolute; everything else is exam-scoped.
  const globalRoots = ['/blog', '/help', '/login', '/register', '/pricing', '/support', '/profile', '/settings'];
  if (globalRoots.some((g) => to === g || to.startsWith(`${g}/`))) return to;
  if (to.startsWith('/')) return `${base}${to}`;
  return `${base}/${to}`;
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link to={to} className="text-slate-400 transition hover:text-white">
        {children}
      </Link>
    </li>
  );
}
