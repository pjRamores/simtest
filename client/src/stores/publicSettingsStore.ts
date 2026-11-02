import { create } from 'zustand';
import { type ExamTemplateMapping, type ExamVisibilityFilter, resolveExamTemplateId } from '@simtest/shared';
import { hasUsableStaticExamCatalog, loadStaticExamCatalog } from '@/lib/staticExamCatalog';

/**
 * Public (unauthenticated) platform settings needed by the hub and exam
 * routes — the admin-controlled exam visibility lists and template mapping.
 * Sourced from the published static snapshot
 * `client/public/data/exam-catalog.json`
 * (Admin ▯ Content ▯ Exam Catalog ▯ Publish). When no snapshot is present,
 * every exam is treated as visible and uses the default template.
 */
interface PublicSettingsState {
  disabledSlugs: string[];
  disabledCategories: string[];
  comingSoonSlugs: string[];
  templates: ExamTemplateMapping;
  loaded: boolean;
  loading: boolean;
  fetch: () => Promise<void>;
}

export const usePublicSettingsStore = create<PublicSettingsState>((set, get) => ({
  disabledSlugs: [],
  disabledCategories: [],
  comingSoonSlugs: [],
  templates: {},
  loaded: false,
  loading: false,
  async fetch() {
    if (get().loading) return;
    set({ loading: true });
    try {
      const snapshot = await loadStaticExamCatalog();
      if (hasUsableStaticExamCatalog(snapshot)) {
        set({
          disabledSlugs: snapshot.exams.disabledSlugs ?? [],
          disabledCategories: snapshot.exams.disabledCategories ?? [],
          comingSoonSlugs: snapshot.exams.comingSoonSlugs ?? [],
          templates: snapshot.exams.templates ?? {},
          loaded: true,
          loading: false,
        });
        return;
      }
    } catch {
      /* no usable snapshot — fall back to defaults (nothing hidden) */
    }
    set({ loaded: true, loading: false });
  },
}));

/** The current exam visibility filter (admin-disabled slugs and categories). */
export function useExamVisibilityFilter(): ExamVisibilityFilter {
  const disabledSlugs = usePublicSettingsStore((s) => s.disabledSlugs);
  const disabledCategories = usePublicSettingsStore((s) => s.disabledCategories);
  const comingSoonSlugs = usePublicSettingsStore((s) => s.comingSoonSlugs);
  return { disabledSlugs, disabledCategories, comingSoonSlugs };
}

/** The admin-assigned template mapping (default + per-category + per-slug). */
export function useExamTemplateMapping(): ExamTemplateMapping {
  return usePublicSettingsStore((s) => s.templates);
}

/** Resolve the template id assigned to a given exam (slug + category). */
export function useResolvedExamTemplateId(slug: string | null | undefined, category: string | null | undefined): string {
  const templates = usePublicSettingsStore((s) => s.templates);
  return resolveExamTemplateId(templates, slug, category);
}

// Kick off an initial fetch as soon as the store is imported in the browser so
// visibility is usually known before the user navigates to an exam route.
if (typeof window !== 'undefined') {
  void usePublicSettingsStore.getState().fetch();
}
