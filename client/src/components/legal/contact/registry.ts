import type { ComponentType } from 'react';
import type { ExamPageContentProps } from '../types';
import DefaultContact from './DefaultContact';

/**
 * Per-exam Contact page content registry, keyed by exam slug. Add an entry to
 * give an exam its own dedicated Contact component; slugs without an entry use
 * {@link DefaultContact} (branded to the active exam).
 */
const EXAM_CONTACT: Record<string, ComponentType<ExamPageContentProps>> = {};

export function getExamContact(slug: string | undefined): ComponentType<ExamPageContentProps> {
  return (slug && EXAM_CONTACT[slug]) || DefaultContact;
}
