/**
 * Exam experience templates.
 *
 * A template bundles a specific exam-taking layout with its matching review
 * layout. The concrete React components live in the client
 * (`client/src/templates/examTemplates.tsx`); this module only holds the
 * component-freemetadata + resolution logic that both the client registry and
 * the API (validation, publishing) share.
 *
 * New templates are added by appending to {@link EXAM_TEMPLATE_METADATA} here
 * and registering the matching components in the client registry.
 */

export interface ExamTemplateMeta {
  /** Stable identifier stored in settings and referenced by the registry. */
  id: string;
  /** Human-readable name shown in the admin picker. */
  name: string;
  /** Short description of the layout/behavior for admins. */
  description: string;
}

export const EXAM_TEMPLATE_METADATA: readonly ExamTemplateMeta[] = [
  {
    id: 'sectioned',
    name: 'Sectioned (per-subject)',
    description: 'Questions grouped into per-subject sections, each with its own timer. The default layout.',
  },
  {
    id: 'continuous',
    name: 'Continuous (single timer)',
    description: 'All questions in one continuous flow governed by a single overall timer.',
  },
  {
    id: 'certification',
    name: 'Certification (one question per screen)',
    description:
      'Certification-exam style: one question per screen with drag-and-drop ordering/matching, question-type badges, flag-for-review, and a review summary before submitting.',
    },
  },
  {
    id: 'certification_linear',
    name: 'Certification \u00b7 Linear (Pearson VUE style)',
    description:
      'Certification-exam style with linear Previous/Next navigation only (no question grid). A Review button on the last question opens a summary of unanswered and marked
      questions, with sequential review and direct jump before submitting.',
    },
  },
  {
    id: 'continuous_focus',
    name: 'Focus (distraction-free)',
    description: 'Continuous single-timer flow with a distraction-free, centered question view and no side question navigator.',
    },
  {
    id: 'continuous_compact',
    name: 'Compact (high-density)',
    description: 'Continuous single-timer flow with a high-density, compact layout and the question navigator for fast scanning.',
    },
  {
    id: 'certification_focus',
    name: 'Certification \u00b7 Focus',
    description: 'Certification style (one question per screen, interactive inputs) with a distraction-free, centered view and no side navigator.',
    },
  {
    id: 'certification_compact',
    name: 'Certification \u00b7 Compact',
    description: 'Certification style (one question per screen, interactive inputs) with a high-density, compact layout.',
    },
  {
    id: 'focus_minimal',
    name: 'Zen (minimal)',
    description: 'Minimal, zen-mode single-question view \u2014 centered, compact, and free of side navigation.',
    },
  ];
}

/** Template used when an exam has no explicit assignment. */
export const DEFAULT_EXAM_TEMPLATE_ID = 'sectioned';

 /** All valid template ids. */
export const EXAM_TEMPLATE_IDS: readonly string[] = EXAM_TEMPLATE_METADATA.map((t) => t.id);

/** True when the id refers to a known template. */
export function isValidExamTemplateId(id: string | null | undefined): boolean {
  return !!id && EXAM_TEMPLATE_IDS.includes(id);
}

/** Admin-assigned template mapping, persisted under `PlatformSettings.exams.templates`. */
export interface ExamTemplateMapping {
  /** Global default; falls back to {@link DEFAULT_EXAM_TEMPLATE_ID}. */
  default?: string;
  /** Per-category default (keyed by {@link ExamCategory}). */
  byCategory?: Record<string, string>;
  /** Per-exam override (keyed by exam slug). Highest precedence. */
  bySlug?: Record<string, string>;
}

/**
 * Resolve the template id for an exam. Precedence:
 * per-slug override → per-category default → global default →
 * {@link DEFAULT_EXAM_TEMPLATE_ID}. Any resolved id that is not a known
 * template falls back to the global/default id.
 */
export function resolveExamTemplateId(mapping: ExamTemplateMapping | null | undefined, slug: string | null | undefined, category: string | null | undefined): string {
  const fallback = isValidExamTemplateId(mapping?.default) ? (mapping!.default as string) : DEFAULT_EXAM_TEMPLATE_ID;

  const candidate = (slug && mapping?.bySlug?.[slug]) || (category && mapping?.byCategory?.[category]) || fallback;

  return isValidExamTemplateId(candidate) ? candidate : fallback;
}
