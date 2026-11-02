import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { DEFAULT_EXAM_TEMPLATE_ID, EXAM_TEMPLATE_METADATA } from '@simtest/shared';

/**
 * A registered exam experience template. Bundles the exam-taking page with its
 * matching review page. Add a new template by appending metadata in
 * `shared/src/exams/templates.ts` and registering the components here.
 */
export interface ExamTemplate {
  id: string;
  name: string;
  description: string;
  Exam: LazyExoticComponent<ComponentType>;
  Review: LazyExoticComponent<ComponentType>;
}

const BatchExamPage = lazy(() => import('@/pages/BatchExamPage'));
const ExamPage = lazy(() => import('@/pages/ExamPage'));
const ReviewPage = lazy(() => import('@/pages/ReviewPage'));

function meta(id: string): Pick<ExamTemplate, 'id' | 'name' | 'description'> {
  const m = EXAM_TEMPLATE_METADATA.find((t) => t.id === id);
  return { id, name: m?.name ?? id, description: m?.description ?? '' };
}

export const EXAM_TEMPLATES: Record<string, ExamTemplate> = {
  sectioned: {
    ...meta('sectioned'),
    Exam: BatchExamPage,
    Review: ReviewPage,
  },
  continuous: {
    ...meta('continuous'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  certification: {
    ...meta('certification'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  certification_linear: {
    ...meta('certification_linear'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  continuous_focus: {
    ...meta('continuous_focus'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  continuous_compact: {
    ...meta('continuous_compact'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  certification_focus: {
    ...meta('certification_focus'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  certification_compact: {
    ...meta('certification_compact'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
  focus_minimal: {
    ...meta('focus_minimal'),
    Exam: ExamPage,
    Review: ReviewPage,
  },
};

/** Resolve a registered template by id, falling back to the default. */
export function getExamTemplate(id: string | null | undefined): ExamTemplate {
  const fallback = EXAM_TEMPLATES[DEFAULT_EXAM_TEMPLATE_ID] as ExamTemplate;
  return (id ? EXAM_TEMPLATES[id] : undefined) ?? fallback;
}
