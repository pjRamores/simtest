import type { ComponentType } from 'react';
import DefaultHelpIntro, { type HelpIntroProps } from './DefaultHelpIntro';

/**
 * Per-exam Help Center intro registry, keyed by exam slug. Add an entry to
 * give an exam its own hero/intro copy; slugs without an entry use
 * {@link DefaultHelpIntro} (branded to the active exam).
 */
const EXAM_HELP_INTRO: Record<string, ComponentType<HelpIntroProps>> = {};

export function getExamHelpIntro(slug: string | undefined): ComponentType<HelpIntroProps> {
  return (slug && EXAM_HELP_INTRO[slug]) || DefaultHelpIntro;
}
