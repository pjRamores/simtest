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

{/* Clean 3-zone top bar */}
<header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/80">
  <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
    <Link
      to="/"
      className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
    >
      Sim<span className="text-sky-700">Test</span>
    </Link>
    <nav aria-label="Primary" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
      <a
        href="#features"
        onClick={(e) => jumpTo(e, 'features', 64)}
        className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
      >
        Features
      </a>
      <a
        href={sectionIds[0] ? `#${sectionIds[0]}` : '#features'}
        onClick={(e) => (sectionIds[0] ? selectCategory(e, sectionIds[0]) : undefined)}
        className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
      >
        Exams
      </a>
      <Link to="/blog" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
        Blog
      </Link>
      <Link to="/help" className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900">
        Help
      </Link>
    </nav>
    <div className="flex items-center gap-3 shrink-0">
      <Link
        to={isAuthenticated ? '/dashboard' : '/login'}
        className="btn-primary !px-4 !py-2 !text-xs"
      >
        {isAuthenticated ? 'Dashboard' : 'Log in'}
      </Link>
    </div>
  </div>
</header>

{/* Hero */}
<section data-panel className="relative isolate border-b border-slate-200/70 bg-white">
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:56px_56px] opacity-35 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
  />

  <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-24 lg:py-28">
    <p className="text-sm font-medium text-sky-700">
      College admission, licensure, civil service, and certification prep
    </p>
    <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
      Pass your next exam with <span className="text-sky-700">realistic practice</span>
    </h1>
    <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
      Choose your exam below to run timed mock tests, review detailed explanations, and pinpoint weak subtopics before exam day.
    </p>

    <div className="mx-auto mt-8 w-full max-w-xl">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 shadow-sm transition-colors focus-within:border-sky-600 focus-within:ring-2 focus-within:ring-sky-600/15">
        <span aria-hidden className="text-slate-400 shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exams — e.g. UPCAT, AWS, nursing, IELTS"
          aria-label="Search exams"
          className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="rounded-md px-1.5 py-0.5 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            ×
          </button>
        )}
      </div>
    </div>

    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
      <a
        href={sectionIds[0] ? `#${sectionIds[0]}` : '#features'}
        onClick={(e) => (sectionIds[0] ? selectCategory(e, sectionIds[0]) : undefined)}
        className="btn-primary !px-6 !py-3"
      >
        Browse exams →
      </a>
      {!isAuthenticated && (
        <Link to="/register" className="btn-secondary !px-6 !py-3">
          Create free account
        </Link>
      )}
    </div>

    {/* Hairline-divided tabular stats */}
    <dl className="mx-auto mt-14 grid max-w-xl grid-cols-3 divide-x divide-slate-200 border-t border-slate-200 pt-8">
      <Stat value={totals.exams} label="Mock exams" suffix="+" />
      <Stat value={totals.categories} label="Categories" />
      <Stat value={totals.questions} label="Practice items" suffix="+" />
    </dl>
  </div>
</section>

{/* Features */}
<section id="features" data-panel className="scroll-mt-16 bg-slate-50 py-16 sm:py-20">
  <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
    <div className="mb-10 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">One platform, every exam</h2>
        <p className="mt-1.5 text-sm text-slate-600 sm:text-base">Consistent simulation, scoring, and review across every supported test.</p>
      </div>
    </div>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {[
        { title: 'Timed simulation', desc: 'Exam-style questions and section pacing that mirror the real test.' },
        { title: 'Instant scoring', desc: 'Per-subject score breakdowns the moment you submit.' },
        { title: 'Progress analytics', desc: 'Track score trends and surface your weakest subtopics.' },
        { title: 'Focused review', desc: 'Clear rationales and explanations for every missed item.' },
      ].map((f, i) => (
        <div
          key={f.title}
          className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700" aria-hidden>
            <FeatureGlyph index={i} className="h-5 w-5" />
          </div>
          <h3 className="mt-4 font-display text-base font-semibold text-slate-900">{f.title}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
        </div>
      ))}
    </div>
  </div>
</section>

<div className="mx-auto w-full max-w-5xl px-4 py-6">
  <AdSlot slotId="landing_in_content" />
</div>

{/* Sticky category selector (underline tabs) */}
{sectionIds.length > 1 && (
  <nav aria-label="Exam categories" className="sticky top-16 z-30 border-y border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {q ? (
        <div className="flex items-center justify-between py-3 text-sm text-slate-600">
          <p className="tabular-nums">
            {matches.length} result{matches.length === 1 ? '' : 's'} for &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap shrink-0"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1 overflow-x-auto py-1">
          {groups.map(({ category }) => {
            const id = `cat-${category}`;
            const active = activeSection === id;
            return (
              <a
                key={category}
                href={`#${id}`}
                onClick={(e) => selectCategory(e, id)}
                title={EXAM_CATEGORY_LABELS[category]}
                className={[
                  'relative whitespace-nowrap shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-sky-700 text-sky-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900',
                ].join(' ')}
              >
                {CATEGORY_SHORT_LABELS[category] ?? EXAM_CATEGORY_LABELS[category]}
              </a>
            );
          })}
        </div>
      )}
    </div>
  </nav>
)}

{/* Search results OR category panels */}
{q ? (
  <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
    {matches.length > 0 ? (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {matches.map((exam, i) => (
          <ExamCard key={exam.slug} exam={exam} index={i} />
        ))}
      </div>
    ) : (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
        <p className="font-display text-lg font-semibold text-slate-900">No exams found</p>
        <p className="mt-1.5 text-sm text-slate-600">No exams match &ldquo;{query}&rdquo;. Try another keyword or browse by category.</p>
        <button
          type="button"
          onClick={() => setQuery('')}
          className="btn-secondary mt-5 !px-4 !py-2 !text-xs"
        >
          Reset search
        </button>
      </div>
    )}
  </section>
) : (
  <div className="divide-y divide-slate-200/80 bg-white">
    {groups.map(({ category, exams }) => (
      <section key={category} id={`cat-${category}`} data-panel className="scroll-mt-32 py-14 sm:py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mb-7 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">{EXAM_CATEGORY_LABELS[category]}</h2>
              <p className="mt-1 text-sm text-slate-600">{EXAM_CATEGORY_DESCRIPTIONS[category]}</p>
            </div>
            <p className="text-xs font-medium tabular-nums text-slate-500 whitespace-nowrap shrink-0">
              {exams.length} {exams.length === 1 ? 'exam' : 'exams'}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {exams.map((exam, i) => (
              <ExamCard key={exam.slug} exam={exam} index={i} />
            ))}
          </div>
        </div>
      </section>
    ))}
  </div>
)}

{/* Quiet editorial footer */}
<footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
  <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
    <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
      <div className="max-w-md">
        <Link to="/" className="font-display text-lg font-extrabold tracking-tight text-white">
          Sim<span className="text-sky-400">Test</span>
        </Link>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-400">
          Independent practice exams and analytics for admission tests, licensure boards, civil service, and professional certifications.
        </p>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
        <Link to="/blog" className="text-slate-300 transition-colors hover:text-white">Blog</Link>
        <Link to="/help" className="text-slate-300 transition-colors hover:text-white">Help Center</Link>
        <Link to="/login" className="text-slate-300 transition-colors hover:text-white">Log in</Link>
        <Link to="/register" className="text-slate-300 transition-colors hover:text-white">Sign up</Link>
      </div>
    </div>
    <div className="mt-8 flex flex-col gap-2 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
      <p>© {new Date().getFullYear()} SimTest. All rights reserved.</p>
      <p>Not affiliated with or endorsed by any official testing or licensing body.</p>
    </div>
  </div>
</footer>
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
    <div ref={ref} className="px-2">
      <dd className="font-display text-2xl font-extrabold tabular-nums text-slate-900 sm:text-3xl">
        {n.toLocaleString()}
        {suffix ?? ''}
      </dd>
      <dt className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">{label}</dt>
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

function ExamCard({ exam }: { exam: ExamDefinition; index: number }) {
  const visibility = useExamVisibilityFilter();
  const comingSoon = isExamComingSoon(exam, visibility);
  const style = {
    '--exam': exam.theme.primary[600],
  } as CSSProperties;

  return (
    <Link
      to={`/${exam.slug}`}
      className="group relative flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
      style={style}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition-transform duration-150 group-hover:scale-105"
          style={{ backgroundColor: exam.theme.primary[600], color: tileTextColor(exam.theme.primary[600]) }}
        >
          {examMarkKey(exam.slug) ? (
            <ExamMark slug={exam.slug} className="h-5 w-5" />
          ) : (
            exam.shortName.slice(0, 2).toUpperCase()
          )}
        </span>
        <span className="text-xs font-medium tabular-nums text-slate-500">
          {exam.examConfig.totalQuestions} items
          {comingSoon ? ' · Preview' : ''}
        </span>
      </div>
      <h3 className="mt-4 font-display text-base font-bold tracking-tight text-slate-900">{exam.shortName}</h3>
      <p className="mt-0.5 line-clamp-1 text-xs font-medium text-slate-500">{exam.fullExamName}</p>
      <p className="mt-2.5 flex-1 line-clamp-2 text-sm leading-relaxed text-slate-600">{exam.tagline}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold transition-colors" style={{ color: exam.theme.primary[700] }}>
        <span>{comingSoon ? 'Preview exam' : 'Start practicing'}</span>
        <span aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5">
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
