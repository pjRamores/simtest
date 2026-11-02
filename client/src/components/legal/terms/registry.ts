import type { ComponentType } from 'react';
import type { ExamPageContentProps } from '../types';
import DefaultTerms from './DefaultTerms';

/**
 * Per-exam Terms content registry, keyed by exam slug. Add an entry here to
 * give an exam its own dedicated Terms component; slugs without an entry use
 * {@link DefaultTerms} (branded to the active exam).
 *
 * Example:
 *   import UpcatTerms from "./exams/upcat";
 *   const EXAM_TERMS = { upcat: UpcatTerms };
 */
const EXAM_TERMS: Record<string, ComponentType<ExamPageContentProps>> = {};

export function getExamTerms(slug: string | undefined): ComponentType<ExamPageContentProps> {
  return (slug && EXAM_TERMS[slug]) || DefaultTerms;
}
