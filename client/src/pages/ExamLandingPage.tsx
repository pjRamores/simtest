import { useState } from 'react';
import { Link } from 'react-router-dom';
import { faqSchema, type FaqItem, isExamComingSoon } from '@simtest/shared';
import { useExam, useExamPath } from '@/contexts/ExamContext';
import SEOHead from '@/components/Seo';
import SubjectIcon from '@/components/SubjectIcon';
import FeatureGlyph from '@/components/FeatureGlyph';
import ExamMark, { examMarkKey } from '@/components/exam/ExamMark';
import { useAuthStore } from '@/stores/authStore';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';

/** Fallback feature items when an exam does not define its own `home.features`. */
const DEFAULT_FEATURES = [
  { title: 'Realistic simulation', desc: 'Timed, exam-style questions that mirror the real format and pacing.' },
  { title: 'Instant scoring', desc: 'Your score and per-subject breakdown appear the moment you submit.' },
  { title: 'Smart analytics', desc: 'Track progress over time and quickly surface your weakest topics.' },
  { title: 'Focused review', desc: 'Read the correct answer and detailed explanation for every item.' },
];

export default function ExamLandingPage() {
  const exam = useExam();
  const xp = useExamPath();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const visibility = useExamVisibilityFilter();
  const comingSoon = isExamComingSoon(exam, visibility);
  const { home, subjects, seo, examConfig } = exam;
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroBadge = comingSoon
    ? 'Coming soon'
    : home.badge && home.badge.trim().toLowerCase() !== 'coming soon'
      ? home.badge
      : null;
  const faqItems: FaqItem[] = home.faq ?? [];
  const featureCards =
    home.features && home.features.length > 0
      ? home.features.map((f) => ({ title: f.title, desc: f.description }))
      : DEFAULT_FEATURES;

  const subjectNoun = exam.subjectNoun?.plural ?? 'Subjects';
  const totalSubjectQuestions = subjects.reduce((sum, s) => sum + (s.questions ?? 0), 0);
  const maxWeight = Math.max(
    ...subjects.map((s) => (s.weightPercentage != null ? s.weightPercentage : s.questions ?? 0)),
    1
  );

  const primaryCtaTo = isAuthenticated ? (isAdmin ? '/admin' : xp('/dashboard')) : '/register';
  const primaryCtaLabel = isAuthenticated ? 'Go to Dashboard →' : 'Get Started →';

  return (
    <div className="overflow-x-clip bg-white">
      <SEOHead
        title={seo.landingTitle}
        description={seo.defaultDescription}
        keywords={seo.keywords}
        bareTitle
        structuredData={faqItems.length ? [faqSchema(faqItems)] : undefined}
      />

      {/* Hero Split */}
      <section className="relative border-b border-slate-200/80 bg-gradient-to-b from-primary-50/70 via-white to-white">
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:pb-16 lg:pt-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-primary-700"
          >
            <span aria-hidden>←</span>
            <span>Browse all exams</span>
          </Link>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Proposition */}
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold tracking-wide text-primary-700">
                {exam.shortName}
                {heroBadge && (
                  <>
                    <span className="mx-2 text-slate-300" aria-hidden>
                      ·
                    </span>
                    <span className="text-slate-600">{heroBadge}</span>
                  </>
                )}
              </p>

              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl">
                <HeroHeadline headline={home.heroHeadline} highlight={home.heroHighlight} />
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                {home.heroSubheadline}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                {comingSoon ? (
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-700">
                    Practice content for this exam is coming soon.
                  </span>
                ) : (
                  <>
                    <Link to={primaryCtaTo} className="btn-primary !px-6 !py-3 !text-sm">
                      {primaryCtaLabel}
                    </Link>
                    {!isAuthenticated && (
                      <Link to="/login" className="btn-secondary !px-6 !py-3 !text-sm">
                        Log in
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Right: Exam Blueprint Snapshot */}
            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
                <div className="flex items-center gap-3.5 border-b border-slate-100 pb-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                    {examMarkKey(exam.slug) ? (
                      <ExamMark slug={exam.slug} className="h-6 w-6" />
                    ) : (
                      <span className="font-display text-sm font-bold">{exam.shortName.slice(0, 2)}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-base font-bold text-slate-900">{exam.name}</h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {examConfig.totalQuestions} questions
                      <span className="mx-1.5 text-slate-300" aria-hidden>
                        ·
                      </span>
                      {examConfig.timeLimit} minutes
                      <span className="mx-1.5 text-slate-300" aria-hidden>
                        ·
                      </span>
                      {subjects.length} {subjectNoun.toLowerCase()}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <p className="text-xs font-semibold text-slate-500">Exam blueprint</p>
                  <ul className="space-y-2.5">
                    {subjects.slice(0, 5).map((s) => {
                      const raw = s.weightPercentage != null ? s.weightPercentage : s.questions ?? 0;
                      const barPct = maxWeight > 0 ? Math.max((raw / maxWeight) * 100, raw > 0 ? 8 : 0) : 0;
                      const metricLabel =
                        s.weightPercentage != null
                          ? `${s.weightPercentage}%`
                          : s.questions != null
                            ? `${s.questions} q`
                            : '—';
                      return (
                        <li key={s.key}>
                          <div className="flex items-baseline justify-between gap-3 text-xs">
                            <span className="truncate font-medium text-slate-700">{s.label}</span>
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-900 tabular-nums">
                              {metricLabel}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-primary-600/85"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {subjects.length > 5 && (
                    <a
                      href="#subjects"
                      className="inline-block pt-1 text-xs font-medium text-primary-700 hover:underline"
                    >
                      + {subjects.length - 5} more {subjectNoun.toLowerCase()} below ↓
                    </a>
                  )}
                </div>
              </div>
            </aside>
          </div>

          {home.heroStats && home.heroStats.length > 0 && (
            <dl className="mt-10 grid grid-cols-2 divide-slate-200/80 border-t border-slate-200/80 pt-7 sm:grid-cols-3 sm:divide-x">
              {home.heroStats.map((stat, i) => (
                <div
                  key={stat.label}
                  className={`${i > 0 ? 'sm:pl-8' : ''} ${i < home.heroStats!.length - 1 ? 'sm:pr-8' : ''} ${
                    i === 2 ? 'col-span-2 mt-4 sm:col-span-1 sm:mt-0' : ''
                  }`}
                >
                  <dd className="font-display text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {stat.value}
                  </dd>
                  <dt className="mt-0.5 text-xs font-medium text-slate-500">{stat.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Features — Asymmetric Split with Tight 2x2 Hairline Panel */}
      <section id="features" className="border-b border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left summary column */}
            <div className="lg:col-span-4">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Why practice here
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Everything you need to build speed, accuracy, and exam-day confidence for the {exam.shortName}.
              </p>
              <dl className="mt-6 space-y-2.5 border-t border-slate-200/80 pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Full mock format</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {examConfig.totalQuestions} items / {examConfig.timeLimit} min
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Coverage</dt>
                  <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {subjects.length} {subjectNoun.toLowerCase()}
                  </dd>
                </div>
                {totalSubjectQuestions > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-slate-500">Blueprint items</dt>
                    <dd className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {totalSubjectQuestions.toLocaleString()}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Right tight 2x2 hairline-divided grid */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white lg:col-span-8">
              <div className="grid sm:grid-cols-2">
                {featureCards.map((f, i) => {
                  const isRightCol = i % 2 === 1;
                  const isBottomRow = i >= 2;
                  return (
                    <div
                      key={f.title}
                      className={`p-6 ${isRightCol ? 'sm:border-l sm:border-slate-100' : ''} ${
                        isBottomRow ? 'border-t border-slate-100' : i > 0 ? 'border-t border-slate-100 sm:border-t-0' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700"
                          aria-hidden
                        >
                          <FeatureGlyph index={i} className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs font-medium text-slate-400 tabular-nums">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                      </div>
                      <h3 className="mt-4 font-display text-base font-bold text-slate-900">{f.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subjects — Balanced Grid Linked to Subject Pages */}
      <section id="subjects" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              What&apos;s covered
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
              {subjects.length} {subjectNoun.toLowerCase()}
              <span className="mx-2 text-slate-300" aria-hidden>
                ·
              </span>
              {examConfig.totalQuestions} questions
              <span className="mx-2 text-slate-300" aria-hidden>
                ·
              </span>
              {examConfig.timeLimit} minutes
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          {subjects.map((subject) => {
            const raw = subject.weightPercentage != null ? subject.weightPercentage : subject.questions ?? 0;
            const barPct = maxWeight > 0 ? Math.max((raw / maxWeight) * 100, raw > 0 ? 8 : 0) : 0;
            return (
              <Link
                key={subject.key}
                to={xp(`/subjects/${subject.slug}`)}
                className="group flex w-full flex-col rounded-xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-primary-300 hover:bg-primary-50/20 sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-700 transition-colors group-hover:bg-primary-100"
                    aria-hidden
                  >
                    <SubjectIcon name={subject.label} className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-primary-700 tabular-nums">
                    {subject.weightPercentage != null
                      ? `${subject.weightPercentage}%`
                      : `${subject.questions} q`}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-slate-900 group-hover:text-primary-800">
                  {subject.label}
                </h3>
                {subject.description && (
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">{subject.description}</p>
                )}
                <div className="mt-4 h-1 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-primary-600/80" style={{ width: `${barPct}%` }} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FAQ — Clean Interactive Accordion */}
      {faqItems.length > 0 && (
        <section className="border-t border-slate-200/80 bg-slate-50/50">
          <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
            <h2 className="text-center font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left font-medium text-slate-900 transition-colors hover:text-primary-700"
                    >
                      <span>{item.question}</span>
                      <span
                        aria-hidden
                        className={`shrink-0 text-slate-400 transition-transform duration-150 ${isOpen ? 'rotate-45 text-primary-700' : ''}`}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4">
                          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                        </svg>
                      </span>
                    </button>
                    {isOpen && (
                      <p className="pb-5 pr-8 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Closing CTA Band */}
      <section className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-10 text-center sm:flex-row sm:px-6 sm:text-left">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
              Ready to test your {exam.shortName} readiness?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {comingSoon
                ? 'Explore other active exam simulators while this one is being prepared.'
                : 'Jump into a timed mock exam or focused subject practice session.'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {!comingSoon && (
              <Link to={primaryCtaTo} className="btn-primary !px-5 !py-2.5 !text-sm">
                {primaryCtaLabel}
              </Link>
            )}
            <Link to="/" className="btn-secondary !px-5 !py-2.5 !text-sm">
              ← All exams
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function HeroHeadline({ headline, highlight }: { headline: string; highlight?: string }) {
  if (!highlight || !headline.includes(highlight)) {
    return <>{headline}</>;
  }
  const [before, after] = headline.split(highlight);
  return (
    <>
      {before}
      <span className="text-primary-700">{highlight}</span>
      {after}
    </>
  );
}
