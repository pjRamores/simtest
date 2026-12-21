import { createContext, type ReactNode, useContext, useEffect } from 'react';
import { type ColorScale, DEFAULT_EXAM_SLUG, type ExamDefinition, type ExamThemePalette } from '@simtest/shared';

/**
 * Exam context + runtime theming.
 *
 * `ExamProvider` exposes the active {@link ExamDefinition} to the tree and
 * writes the exam's color palette onto `document.documentElement` as CSS
 * custom properties. Tailwind v4 exposes its `@theme` tokens as `:root` CSS
 * variables (e.g. `--color-primary-500`), so overriding them at the document
 * root instantly re-themes every utility that references them.
 */

const ExamContext = createContext<ExamDefinition | null>(null);

 /** localStorage key remembering the last exam the user was in. */
 const ACTIVE_EXAM_KEY = 'mockexam.activeExam';

 /** The slug of the exam the user is currently (or was last) in. Used to build
 * exam-scoped links from global pages and to redirect legacy unprefixed
 * routes. Falls back to the default exam.
 */

export function getActiveExamSlug(): string {
 try {
  return localStorage.getItem(ACTIVE_EXAM_KEY) || DEFAULT_EXAM_SLUG;
 } catch {
  return DEFAULT_EXAM_SLUG;
 }
 }

 const SCALE_STOPS: (keyof ColorScale)[] = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

 function collectThemeVars(theme: ExamThemePalette): Record<string, string> {
  const vars: Record<string, string> = {};

  for (const stop of SCALE_STOPS) {
    vars[`--color-primary-${stop}`] = theme.primary[stop];
    vars[`--color-secondary-${stop}`] = theme.secondary[stop];
  }

  // Legacy single-value tokens used by `.btn-*` and focus styles.
  vars['--color-primary'] = theme.primary[700];
  vars['--color-primary-dark'] = theme.primary[800];
  vars['--color-primary-light'] = theme.primary[600];
  vars['--color-secondary'] = theme.secondary[600];
  vars['--color-accent'] = theme.accent;

  if (theme.fontSans) {
    vars['--font-sans'] = theme.fontSans;
  }

  return vars;
}

/** Apply an exam theme to the document root; returns a cleanup that restores defaults. */
export function applyExamTheme(theme: ExamThemePalette): () => void {
  const root = document.documentElement;
  const vars = collectThemeVars(theme);

  for (const [name, value] of Object.entries(vars)) {
    root.style.setProperty(name, value);
  }

  return () => {
    for (const name of Object.keys(vars)) {
      root.style.removeProperty(name);
    }
  };
}
/**
 * Apply an exam-specific favicon and browser theme color. Generates an inline
 * SVG favicon (the exam glyph, or its initials, on the exam's primary color)
 * and points `<link rel="icon">` at it. Returns a cleanup that restores the
 * previous favicon and theme-color (e.g. when returning to the hub).
 */
export function applyExamFavicon(exam: ExamDefinition): () => void {
  const head = document.head;
  const bg = exam.theme.primary[600];
  const glyph = exam.chrome?.brandGlyph;
  const useEmoji = Boolean(glyph);
  const label = useEmoji ? (glyph as string) : exam.shortName.slice(0, 2).toUpperCase();
  const fontSize = useEmoji ? 60 : 42;
  const textFill = useEmoji ? '#000000' : '#fffff';
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>` +
    `<rect width='100' height='100' rx='22' fill='${bg}'/>` +
    `<text x='50' y='54' dominant-baseline='central' text-anchor='middle'` +
    `font-size='${fontSize}' font-weight='700'` +
    `font-family='Inter, \"Apple Color Emoji\", \"Segoe UI Emoji\", sans-serif'` +
    `fill='${textFill}'>${label}</text>` +
    `</svg>`;
  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;

  let link = head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const createdLink = !link;
  const prevHref = link?.getAttribute('href') ?? null;
  const prevType = link?.getAttribute('type') ?? null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'icon');
    head.appendChild(link);
  }
  link.setAttribute('type', 'image/svg+xml');
  link.setAttribute('href', href);

  const themeMeta = head.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const prevTheme = themeMeta?.getAttribute('content') ?? null;
  themeMeta?.setAttribute('content', bg);

  return () => {
    if (createdLink) {
      link?.remove();
    } else if (link) {
      if (prevHref !== null) link.setAttribute('href', prevHref);
      if (prevType !== null) link.setAttribute('type', prevType);
      else link.removeAttribute('type');
    }
    if (themeMeta && prevTheme !== null) themeMeta.setAttribute('content', prevTheme);
  };
}

export interface ExamProviderProps {
  exam: ExamDefinition;
  children: ReactNode;
}

export function ExamProvider({ exam, children }: ExamProviderProps): JSX.Element {
  useEffect(() => {
    const restoreTheme = applyExamTheme(exam.theme);
    const restoreFavicon = applyExamFavicon(exam);
    return () => {
      restoreTheme();
      restoreFavicon();
    };
  }, [exam]);

  // Remember the active exam so global pages and legacy routes stay scoped.
  useEffect(() => {
    try {
      localStorage.setItem(ACTIVE_EXAM_KEY, exam.slug);
    } catch {
      /* ignore storage errors */
    }
  }, [exam]);

  return <ExamContext.Provider value={exam}>{children}</ExamContext.Provider>;
}

/** The active exam, or `null` when outside an exam context (e.g. the hub). */
export function useOptionalExam(): ExamDefinition | null {
  return useContext(ExamContext);
}

/** The active exam. Throws when used outside an {@link ExamProvider}. */
export function useExam(): ExamDefinition {
  const exam = useContext(ExamContext);
  if (!exam) {
      throw new Error('useExam must be used within an ExamProvider');
    }
    return exam;
}

/** Build an exam-scoped path, e.g. examPath(exam, "/dashboard") -> "/upcat/dashboard". */
export function examPath(exam: ExamDefinition, path = ''): string {
  const suffix = path && !path.startsWith('/') ? `/${path}` : path;
  return `/${exam.slug}${suffix}`;
}
/**
 * Returns a builder that prefixes a path with the current exam slug (or the
 * last-active / default exam when used on a global page). Use for exam-scoped
 * navigation, e.g. `const xp = useExamPath(); navigate(xp("/dashboard"))`.
 */
export function useExamPath(): (path?: string) => string {
  const exam = useOptionalExam();
  const slug = exam?.slug ?? getActiveExamSlug();
  return (path = '') => {
    const suffix = path && !path.startsWith('/') ? `/${path}` : path;
    return `/${slug}${suffix}`;
  };
}
