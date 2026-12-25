import { Link } from 'react-router-dom';
import { faqSchema, type FaqItem, isExamComingSoon } from '@simtest/shared';
import { useExam, useExamPath } from '@/contexts/ExamContext';
import SEOHead from '@/components/Seo';
import SubjectIcon from '@/components/SubjectIcon';
import FeatureGlyph from '@/components/FeatureGlyph';
import { useAuthStore } from '@/stores/authStore';
import { useExamVisibilityFilter } from '@/stores/publicSettingsStore';

/** Fallback feature cards when an exam does not define its own `home.features`. */
const DEFAULT_FEATURES = [
  { title: 'Realistic simulation', desc: 'Timed, exam-style questions that mirror the real format.' },
  { title: 'Instant scoring', desc: 'Your score and per-subject breakdown the moment you submit.' },
  { title: 'Smart analytics', desc: 'Track progress over time and surface your weak areas.' },
  { title: 'Focused review', desc: 'See the correct answer and explanation for every item.' },
];

export default function ExamLandingPage() {
  const exam = useExam();
  const xp = useExamPath();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const visibility = useExamVisibilityFilter();
  const comingSoon = isExamComingSoon(exam, visibility);
  const { home, subjects, seo, examConfig } = exam;
  // The hero badge reflects the admin coming-soon flag, not the exam's static
  // `'home.badge'` (many stub exams hardcode "Coming soon"). Show "Coming soon"
  // only when admin-tagged; otherwise keep genuine marketing badges and drop
  // the stale coming-soon one.
  const heroBadge = comingSoon ? 'Coming soon' : home.badge && home.badge.trim().toLowerCase() !== 'coming soon' ? home.badge : null;
  const faqItems: FaqItem[] = home.faq ?? [];
  const featureCards = home.features && home.features.length > 0 ? home.features.map((f) => ({ title: f.title, desc: f.description })) : DEFAULT_FEATURES;
  return (
    <div className="overflow-hidden">
      <SEOHead
        title={seo.landingTitle}
        description={seo.defaultDescription}
        keywords={seo.keywords}
        bareTitle
        structuredData={faqItems.length ? [faqSchema(faqItems)] : undefined}
      />

      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-primary-50 via-white to-white">
        <div aria-hidden className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary-200/40 blur-3xl" />
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:py-28">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-primary-600">
            <span aria-hidden /> Browse all exams
          </Link>
          {heroBadge && (
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold text-primary-700">
              <span className="h-2 w-2 rounded-full bg-primary-500" />
              {heroBadge}
            </span>
          )}
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-5xl lg:text-6xl">
            <HeroHeadline headline={home.heroHeadline} highlight={home.heroHighlight} />
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-gray-600">{home.heroSubheadline}</p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            {comingSoon ? (
              <span className="rounded-lg border border-primary-200 bg-primary-50 px-5 py-3 text-sm font-medium text-primary-700">
                Practice content for this exam is coming soon.
              </span>
            ) : isAuthenticated ? (
              <Link to={isAdmin ? '/admin' : xp('/dashboard')} className="btn-primary text-base !px-6 !py-3">
                Go to Dashboard →
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-base !px-6 !py-3">
                  Get Started →
                </Link>
                <Link to="/login" className="btn-secondary text-base !px-6 !py-3">
                  Log In
                </Link>
              </>
            )}
          </div>

          {home.heroStats && home.heroStats.length > 0 && (
            <dl className="mx-auto mt-12 grid max-w-lg grid-cols-3 gap-6 text-sm">
              {home.heroStats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-gray-500">{stat.label}</dt>
                  <dd className="mt-1 text-2xl font-bold text-primary-700">{stat.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">Why practice here</h2>
          <p className="mt-2 text-gray-600">Everything you need to prepare for the {exam.shortName}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featureCards.map((f, i) => (
            <div key={f.title} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div className="text-primary-600" aria-hidden>
                <FeatureGlyph index={i} />
              </div>
              <h3 className="mt-3 font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-1 text-sm text-gray-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Subjects */}
      <section id="subjects" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900">What's covered</h2>
          <p className="mt-2 text-gray-600">
            {subjects.length} {(exam.subjectNoun?.plural ?? 'Subjects')}. {examConfig.totalQuestions} questions • {examConfig.timeLimit} minutes
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-5">
          {subjects.map((subject) => (
            <div
              key={subject.key}
              className="w-full rounded-xl border border-slate-200/90 bg-white p-6 transition-colors hover:border-slate-300 sm:w-[calc(50%-0.625rem)] lg:w-[calc(25%-0.9375rem)]"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-50 text-primary-700" aria-hidden>
                <SubjectIcon name={subject.label} className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">{subject.label}</h3>
              {subject.description && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{subject.description}</p>}
              <p className="mt-3 text-xs font-medium text-primary-700 tabular-nums">
                {subject.weightPercentage != null ? `${subject.weightPercentage}% of exam` : `${subject.questions} questions`}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      {faqItems.length > 0 && (
        <section className="mx-auto max-w-3xl px-4 py-16">
          <h2 className="mb-8 text-center text-3xl font-bold tracking-tight text-gray-900">Frequently asked questions</h2>
          <dl className="space-y-6">
            {faqItems.map((item) => (
              <div key={item.question} className="rounded-2xl border border-gray-100 bg-white p-6">
                <dt className="font-semibold text-gray-900">{item.question}</dt>
                <dd className="mt-2 text-sm leading-relaxed text-gray-600">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Back to hub */}
      <div className="mx-auto max-w-6xl px-4 pb-16 text-center">
        <Link to="/" className="text-sm font-medium text-primary-700 hover:underline">
          ← Browse all exams
        </Link>
      </div>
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
      <span className="bg-gradient-to-r from-primary-600 to-primary-400 bg-clip-text text-transparent">{highlight}</span>
      {after}
    </>
  );
}
