import { Link } from 'react-router-dom';
import { HUB_BRAND, listImplementedExams, isExamHidden } from '@simtest/shared';
import { useAuthStore } from '@/stores/authStore';
import { useOptionalExam, useExamPath } from '@/contexts/ExamContext';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';

/* _____________________________________________________________

 * Site-wide footer
 *   - Slate-900 dark background, white text
 *   - 3-column layout that collapses on mobile
 *   - Bottom bar with copyright and "Made with ♥ for learners worldwide"
 *   - Includes the mandatory non-affiliation disclaimer
 * ____________________________________________________________ */
export default function Footer() {
  const year = new Date().getFullYear();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const exam = useOptionalExam();
  const visibility = useExamVisibilityFilter();
  const xp = useExamPath();
  const base = xp('');
  const homePath = base;
  const brandName = exam ? exam.name : HUB_BRAND.name;
  const tagline = exam
    ? `A modern practice platform for the ${exam.shortName}. Realistic exams, instant scoring, and analytics — built to help learners walk into exam day prepared.`
    : HUB_BRAND.tagline;
  const disclaimer = exam ? `Not affiliated with, endorsed by, or connected to ${exam.fullExamName} or its administering body.` : HUB_BRAND.disclaimer;

  return (
    <footer role="contentinfo" className="mt-auto bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
{/* Column 1: brand + tagline + disclaimer */}
<div>
  <Link to={homePath} className="inline-flex items-center gap-2 text-lg font-bold text-white">
    <span className="text-2xl">®</span>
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

{/* Column 3: subjects (in-exam) or exam catalog (hub) */}
<div>
  {exam ? (
    <>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">{exam.shortName} Subjects</h3>
      <ul className="mt-4 space-y-2 text-sm">
        {exam.subjects.map((s) => (
          <FooterLink key={s.key} to={`/${exam.slug}/subjects/${s.slug}`}>
            {s.label}
          </FooterLink>
        ))}
      </ul>
    </>
  ) : (
    <>
      <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">Browse Exams</h3>
      <ul className="mt-4 space-y-2 text-sm">
        {listImplementedExams()
          .filter((e) => !isExamHidden(e, visibility) && e.slug !== 'upcat')
          .map((e) => (
            <FooterLink key={e.slug} to={`/${e.slug}`}>
              {e.shortName}
            </FooterLink>
          ))}
        <FooterLink to="/">All exams</FooterLink>
      </ul>
    </>
  )}
</div>

{/* Column 4: feedback */}
<div>
  <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-200">Support</h3>
  <p className="mt-4 text-sm text-slate-400">
    Have feedback or questions? Reach out using the{' '}
    <Link to={`${base}/contact`} className="text-primary-300 hover:text-primary-200">
      contact form
    </Link>
    . We read every message and aim to respond promptly.
  </p>
</div>
</div>

<hr className="my-8 border-slate-800" />

<div className="flex flex-col items-center justify-between gap-3 text-xs text-slate-400 sm:flex-row">
  <p>
    © {year} {brandName}. All rights reserved.
  </p>
  <p className="flex items-center gap-1">
    Made with{' '}
    <span aria-hidden className="text-primary-400">
      ❤
    </span>{' '}
    for learners worldwide
  </p>
</div>
</div>
</footer>
  );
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
