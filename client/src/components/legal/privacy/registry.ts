import type { ComponentType } from 'react';
import type { ExamPageContentProps } from '../types';
import DefaultPrivacy from './DefaultPrivacy';

/**
 * Per-exam Privacy Policy content registry, keyed by exam slug. Add an entry
 * to give an exam its own dedicated Privacy component; slugs without an entry
 * use {@link DefaultPrivacy} (branded to the active exam).
 */
const EXAM_PRIVACY: Record<string, ComponentType<ExamPageContentProps>> = {};

export function getExamPrivacy(slug: string | undefined): ComponentType<ExamPageContentProps> {
  return (slug && EXAM_PRIVACY[slug]) || DefaultPrivacy;
}
