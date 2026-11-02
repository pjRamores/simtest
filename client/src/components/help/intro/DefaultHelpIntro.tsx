import type { ExamDefinition } from '@simtest/shared';
import { HUB_BRAND } from '@simtest/shared';

export interface HelpIntroProps {
  exam: ExamDefinition | null;
}

/**
 * Default Help Center hero/intro copy block (heading + description).
 *
 * Rendered at the top of HelpCenterPage. The rest of the page (search,
 * category grid) stays shared and data-driven; only this intro copy is
 * per-exam overridable via the help-intro registry, so an exam can customize
 * its help landing message without forking the whole page.
 */
export default function DefaultHelpIntro({ exam }: HelpIntroProps) {
  const brand = exam ? exam.name : HUB_BRAND.name;
  return (
    <>
      <h1 className="text-3xl font-bold text-slate-900">Help Center</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-700">Learn every {brand} feature without leaving context. Search guides, open category docs, and replay onboarding tours.</p>
    </>
  );
}
