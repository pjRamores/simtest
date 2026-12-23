import { Link } from 'react-router-dom';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { type ExamDefinition, EXAM_CATEGORY_DESCRIPTIONS, EXAM_CATEGORY_LABELS, type FaqItem, faqSchema, isExamComingSoon, listExamsByCategory, organizationSchema, webApplicationSchema } from '@simtest/shared';
import SEOHead from '@/components/Seo';
import AdSlot from '@/components/AdSlot';
import FeatureGlyph from '@/components/FeatureGlyph';
import ExamMark, { examMarkKey } from '@/components/exam/ExamMark';
import { usePublicSettingsStore, useExamVisibilityFilter } from '@/stores/publicSettingsStore';
import { useAuthStore } from '@/stores/authStore';

const HUB_FAQ: FaqItem[] = [
  {
    question: 'What is SimTest?',
    answer:
      'SimTest is an online practice-exam platform for students and professionals. It offers realistic, timed mock exams across college admission, licensure, civil service, and certification tests, with instant scoring and analytics.',
  },
  {
    question: 'How do I get started with SimTest?',
    answer:
      'Create a free account, choose your exam, and start a timed practice test. Your dashboard tracks scores, weak areas, and progress over time so you can focus your review.',
  },
  {
    question: 'Which exams does SimTest cover?',
    answer:
      'SimTest covers college and secondary admission tests, graduate admission, licensure and board exams, civil service and government entrance exams, and professional certifications.',
  },
];

/** Short chip labels for the sticky category selector so they fit without scrolling. */
const CATEGORY_SHORT_LABELS: Record<string, string> = {
  college_admission: 'College',
  secondary_admission: 'Secondary',
  graduate_admission: 'Graduate',
  licensure: 'Licensure',
  civil_service: 'Civil Service',
  government_entrance: 'Government',
  professional_certification: 'Certification',
  skills_certification: 'TESDA',
  language_proficiency: 'Language',
};

/**
 * Generic mock-exam hub shown at `/`.
 *
 * Lists every registered exam grouped by category, linking to each exam's
 * themed home at `/:examSlug`. Exams without seeded content are shown with a
 * "Coming soon" badge. Admin-disabled exams and categories are omitted.
 *
 * Motion: sections and cards fade/slide in on scroll, hero stats count up,
 * and a sticky category bar scroll-spies the catalog. All motion respects
 * `prefers-reduced-motion`.
 */
/**
 * Smoothly scrolls the page to an element, with a controlled easing/duration
 * so the motion never feels abrupt. Honors `prefers-reduced-motion` by jumping
 * instantly. `offset` accounts for the sticky category bar so headings aren't
 * hidden underneath it.
 */
function smoothScrollToId(id: string, offset = 0) {
  const el = document.getElementById(id);
  if (!el) return;
  const targetY = Math.max(0, el.getBoundingClientRect().top + window.scrollY - offset);
  const startY = window.scrollY;
  const distance = targetY - startY;
  if (Math.abs(distance) < 2) return;
  // Deliberately slow, cinematic scroll. Duration scales with distance and is
  // clamped so both short and long jumps read as a smooth, unhurried glide.
  // We animate even under `prefers-reduced-motion` because this is direct,
  // user-initiated navigation feedback (not decorative/auto motion).
  const duration = Math.min(1600, Math.max(900, Math.abs(distance) * 0.9));
  // easeInOutCubic - gentle acceleration and deceleration for a slow-motion feel.
  const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let startTime: number | null = null;
  const step = (now: number) => {
    if (startTime === null) startTime = now;
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, startY + distance * easeInOutCubic(progress));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Vertical offset that keeps section headings just clear of the sticky category bar. */
const CATEGORY_SCROLL_OFFSET = 24;
export default function HubLandingPage() {
  const fetchSettings = usePublicSettingsStore((s) => s.fetch);
  const visibility = useExamVisibilityFilter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
// Refresh visibility on mount so admin changes reflect without a redeploy.
useEffect(() => {
  void fetchSettings();
}, [fetchSettings]);

const groups = listExamsByCategory(visibility);
const [query, setQuery] = useState('');
const q = query.trim().toLowerCase();

const matches = useMemo(() => {
  if (!q) return [];
  return groups.flatMap((g) => g.exams).filter((e) => [e.shortName, e.name, e.fullExamName, e.tagline, EXAM_CATEGORY_LABELS[e.category]].join(' ').toLowerCase().includes(q));
}, [q, groups]);

// Animate each category panel in as it scrolls into view.
usePanelReveal([groups.length, q === '']);

const totals = useMemo(() => {
  const exams = groups.reduce((n, g) => n + g.exams.length, 0);
  const questions = groups.reduce((n, g) => n + g.exams.reduce((m, e) => m + e.examConfig.totalQuestions, 0), 0);
  return { exams, categories: groups.length, questions };
}, [groups]);

const sectionIds = useMemo(() => groups.map((g) => `cat-${g.category}`), [groups]);
const scrollSpyActive = useScrollSpy(sectionIds);
// While a category chip is clicked, pin the highlight to it (the scroll-spy)
// can miss the target on a programmatic jump). Released on manual scroll.
const [pinnedCategory, setPinnedCategory] = useState<string | null>(null);
const activeSection = pinnedCategory ?? scrollSpyActive;

const jumpTo = (e: React.MouseEvent, id: string, offset = CATEGORY_SCROLL_OFFSET) => {
  e.preventDefault();
  smoothScrollToId(id, offset);
};

/** Jump to a category and keep its chip highlighted until the user scrolls. */
const selectCategory = (e: React.MouseEvent, id: string) => {
  jumpTo(e, id);
  setPinnedCategory(id);
};

// Release the pinned highlight as soon as the user scrolls manually, so the
// scroll-spy resumes control. Programmatic scrolling (rAF) fires no input
// events, so the pin survives the click-to-scroll animation.
useEffect(() => {
  if (!pinnedCategory) return;
  const release = () => setPinnedCategory(null);
  window.addEventListener('wheel', release, { passive: true, once: true });
  window.addEventListener('touchmove', release, { passive: true, once: true });
  window.addEventListener('keydown', release, { once: true });
  return () => {
    window.removeEventListener('wheel', release);
    window.removeEventListener('touchmove', release);
    window.removeEventListener('keydown', release);
  };
}, [pinnedCategory]);
return (
  <div>
<SEOHead
  title="SimTest – Practice Exams for Students & Professionals"
  description="Realistic, timed mock exams for college admission tests, licensure and board exams, civil service, professional certifications, and more."
  keywords={['mock exam', 'reviewer online', 'online practice test', 'board exam reviewer', 'civil service exam reviewer']}
  bareTitle
  structuredData={[organizationSchema(), webApplicationSchema(), faqSchema(HUB_FAQ)]}
/>

{/* Hero */}
<section data-panel className="relative isolate flex min-h-screen flex-col justify-center overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white">
  {/* Aurora background */}
  <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
    <div className="animate-float-slow absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-sky-400/30 blur-3xl" />
    <div className="animate-float-slow-2 absolute top-8 right-[15%] h-80 w-80 rounded-full bg-sky-300/25 blur-3xl" />
    <div className="animate-float-slow absolute -bottom-10 left-10 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
    <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:48px_48px]
      opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_70%)] ">
    </div>
  </div>

  <div className="mx-auto max-w-4xl px-4 py-20 text-center">
    <span
      data-panel-item
      className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 backdrop-blur"
    >
      <span className="h-2 w-2 rounded-full bg-sky-500" />
      Built for Philippine students & professionals
    </span>
    <h1 data-panel-item style={{ transitionDelay: '80ms' }} className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
      Pass your next exam with <span className="bg-gradient-to-r from-sky-500 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">realistic practice</span>
    </h1>
    <p data-panel-item style={{ transitionDelay: '160ms' }} className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
      Choose your exam below to start timed mock tests, track your progress, and target your weak areas – from college admission to professional licensure and certification.
    </p>

    <div data-panel-item style={{ transitionDelay: '240ms' }} className="mx-auto mt-8 w-full max-w-xl">
      <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 shadow-sm focus-within:border-sky-400 focus-within:ring-2
        focus-within:ring-sky-100">
        <span aria-hidden className="text-slate-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
        </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 60+ exams – e.g. AWS, nursing, IELTS..."
            aria-label="Search exams"
            className="w-full bg-transparent text-sm text-slate-700 placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="text-slate-400 transition hover:text-slate-600">
              ×
            </button>
          )}
        </div>
      </div>

      <div data-panel-item style={{ transitionDelay: '320ms' }} className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          href={sectionIds[0] ? `#${sectionIds[0]}` : '#features'}
          onClick={(e) => (sectionIds[0] ? selectCategory(e, sectionIds[0]) : undefined)}
          className="rounded-lg bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-sky-700"
        >
          Browse exams →
        </a>
        {!isAuthenticated && (
          <Link
            to="/login"
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-50"
          >
            Log in
          </Link>
        )}
      </div>

      {/* Animated stats */}
      <dl data-panel-item style={{ transitionDelay: '400ms' }} className="mx-auto mt-14 grid max-w-lg grid-cols-3 gap-6">
        <Stat value={totals.exams} label="Mock exams" suffix="+" />
        <Stat value={totals.categories} label="Categories" />
        <Stat value={totals.questions} label="Practice items" suffix="+" />
      </dl>
    </div>
  </section>
{/* Features */}
<section id="features" data-panel className="flex flex-col justify-center py-24">
  <div className="mx-auto w-full max-w-6xl px-4">
    <div data-panel-item className="mb-10 text-center">
      <h2 className="text-3xl font-bold tracking-tight text-slate-900">One platform, every exam</h2>
      <p className="mt-2 text-slate-600">Realistic practice built the same way for every exam we support.</p>
    </div>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {[
        { title: 'Realistic simulation', desc: 'Timed, exam-style questions that mirror each real test.' },
        { title: 'Instant scoring', desc: 'Scores and per-subject breakdowns the moment you submit.' },
        { title: 'Smart analytics', desc: 'Track progress over time and surface your weak areas.' },
        { title: 'Focused review', desc: 'See the correct answer and explanation for every item.' },
      ].map((f, i) => (
        <div
          key={f.title}
          data-panel-item
          style={{ transitionDelay: `${120 + i * 80}ms` }}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="text-primary-600" aria-hidden>
            <FeatureGlyph index={i} />
          </div>
          <h3 className="mt-3 font-semibold text-slate-900">{f.title}</h3>
          <p className="mt-1 text-sm text-slate-600">{f.desc}</p>
        </div>
      ))}
    </div>
  </div>
</section>

<div className="mx-auto w-full max-w-5xl px-4 py-6">
  <AdSlot slotId="landing_in_content" />
</div>

{/* Sticky category selector (below "One platform") */}
{sectionIds.length > 1 && (
  <nav aria-label="Exam categories" className="sticky top-0 z-30 border-y border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
    <div className="mx-auto max-w-6xl px-4 py-3">
      {q ? (
        <p className="text-center text-xs text-slate-500">
          {matches.length} result{matches.length === 1 ? '' : 's'} for "{query}"
        </p>
      ) : (
        sectionIds.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {groups.map(({category}) => {
              const id = `cat-${category}`;
              const active = activeSection === id;
              return (
                <a
                  key={category}
                  href={`#${id}`}
                  onClick={(e) => selectCategory(e, id)}
                  title={EXAM_CATEGORY_LABELS[category]}
                  className={[
                    'rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors',
                    active ? 'bg-sky-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                  ].join(' ')}
                >
                  {CATEGORY_SHORT_LABELS[category] ?? EXAM_CATEGORY_LABELS[category]}
                </a>
              );
            })}
          </div>
        )
      )}
    </div>
  </nav>
)}
{/* Search results OR category panels */}
{q ? (
  <section className="mx-auto w-full max-w-6xl px-4 py-16">
    {matches.length > 0 ? (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {matches.map((exam, i) => (
          <ExamCard key={exam.slug} exam={exam} index={i} />
        ))}
      </div>
    ) : (
      <div className="py-24 text-center">
        <p className="text-4xl" aria-hidden="true">{'>'}</p>
        <p className="mt-3 text-slate-600">No exams match "{query}". Try a different keyword.</p>
      </div>
    )}
  </section>
) : (
  groups.map(({category, exams}, idx) => (
    <section key={category} id={`cat-${category}`} data-panel className={`scroll-mt-6 py-16 ${idx === groups.length - 1 ? 'min-h-screen' : ''}`}>
      <div className="mx-auto w-full max-w-6xl px-4">
        <div data-panel-item className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">Category</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{EXAM_CATEGORY_LABELS[category]}</h2>
          <p className="mt-1 text-sm text-slate-500">{EXAM_CATEGORY_DESCRIPTIONS[category]}</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {exams.map((exam, i) => (
            <ExamCard key={exam.slug} exam={exam} index={i} />
          ))}
        </div>
      </div>
    </section>
  ))
)}
</div>
  );
}

/* --- Count-up hero stat --------------------------------------------------- */
function Stat({ value, label, suffix }: { value: number; label: string; suffix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setRun(true);
          obs.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const n = useCountUp(value, run);

  return (
    <div ref={ref}>
      <dd className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
        {n.toLocaleString()}
        {suffix ?? ''}
      </dd>
      <dt className="mt-1 text-sm text-slate-500">{label}</dt>
    </div>
  );
}

/* --- Exam card ------------------------------------------------------------*/

/** Picks legible monogram text for a tile color: white on dark tiles, slate-900 on light ones. */
function tileTextColor(hex: string): string {
  const f = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum =
    0.2126 * f(parseInt(hex.slice(1, 3), 16) / 255) +
    0.7152 * f(parseInt(hex.slice(3, 5), 16) / 255) +
    0.0722 * f(parseInt(hex.slice(5, 7), 16) / 255);
  return 1.05 / (lum + 0.05) >= 4.5 ? '#ffffff' : '#0f172a';
}

function ExamCard({ exam, index }: { exam: ExamDefinition; index: number }) {
  const visibility = useExamVisibilityFilter();
  const comingSoon = isExamComingSoon(exam, visibility);
  const style = {
    borderTopColor: exam.theme.primary[600],
    borderTopWidth: 4,
    transitionDelay: `${Math.min(index, 6) * 60}ms`,
    '--exam': exam.theme.primary[500],
  } as CSSProperties;

  return (
    <Link
      to={`/${exam.slug}`}
      data-panel-item
      className="group relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1
      hover:shadow-[0_18px_40px_-16px_var(--exam)]"
      style={style}
    >
      <div className="flex items-center justify-between">
        <span
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold shadow-sm transition group-hover:scale-110"
          style={{ backgroundColor: exam.theme.primary[600], color: tileTextColor(exam.theme.primary[600]) }}
        >
          {examMarkKey(exam.slug) ? (
            <ExamMark slug={exam.slug} className="h-5 w-5" />
          ) : (
            exam.shortName.slice(0, 2).toUpperCase()
          )}
        </span>
        {comingSoon && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">Coming soon</span>}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{exam.shortName}</h3>
      <p className="mt-1 text-sm text-slate-500">{exam.fullExamName}</p>
      <p className="mt-3 flex-1 text-sm text-slate-600">{exam.tagline}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: exam.theme.primary[700] }}>
        {comingSoon ? 'Preview' : 'Start practicing'}
        <span aria-hidden className="transition group-hover:translate-x-0.5">
          →
        </span>
      </span>
    </Link>
  );
}

/**
 * Toggles `panel-in` on every `[data-panel]` as it enters/leaves the central
 * band of the viewport, so each category's content animates in on arrival and
 * re-animates when revisited (Apple-style).
 */
function usePanelReveal(deps: React.DependencyList): void {
  useEffect(() => {
    const panels = document.querySelectorAll<HTMLElement>('[data-panel]');
    if (panels.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle('panel-in', entry.isIntersecting);
        });
      },
      { rootMargin: '-40% 0px -40% 0px', threshold: 0 },
    );
    panels.forEach((panel) => observer.observe(panel));
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* —— Scroll-spy for the sticky category nav --------------- */
function useScrollSpy(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(',');

  useEffect(() => {
    if (ids.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: [0, 0.25, 0.5, 1] },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return active;
}

/* —— Count-up animation (respects reduced motion) --------------- */
function useCountUp(target: number, run: boolean, durationMs = 1200): number {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!run) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, durationMs]);

  return val;
}
