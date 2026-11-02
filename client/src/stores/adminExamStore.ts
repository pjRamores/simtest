import { create } from 'zustand';
import { DEFAULT_EXAM_SLUG, isValidExamSlug } from '@simtest/shared';

/**
 * Admin "content exam" selection.
 *
 * Admin content pages (Question Sets, Questions, Passages, Exam Sessions,
 * Analytics, Dashboard, ...) resolve their per-exam database from the
 * `X-Exam-Slug` request header. This store holds the exam an admin is
 * currently managing — kept **separate** from the reviewee's active exam
 * (`mockexam.activeExam`) so switching admin context never re-themes the
 * public site. A valid exam is always selected; it defaults to UPCAT.
 */

const ADMIN_EXAM_KEY = 'mockexam.adminExam';

function readStoredSlug(): string {
  try {
    const stored = localStorage.getItem(ADMIN_EXAM_KEY);
    if (stored && isValidExamSlug(stored)) return stored;
  } catch {
    /* ignore storage errors */
  }
  return DEFAULT_EXAM_SLUG;
}

/** Synchronous read for the axios interceptor on admin requests. */
export function getAdminExamSlug(): string {
  return readStoredSlug();
}

interface AdminExamState {
  slug: string;
  setSlug: (slug: string) => void;
}

export const useAdminExamStore = create<AdminExamState>((set) => ({
  slug: readStoredSlug(),
  setSlug: (slug) => {
    // Exam type is mandatory — fall back to the default for unknown slugs.
    const next = isValidExamSlug(slug) ? slug : DEFAULT_EXAM_SLUG;
    try {
      localStorage.setItem(ADMIN_EXAM_KEY, next);
    } catch {
      /* ignore storage errors */
    }
    set({ slug: next });
  },
}));

/** Imperative setter for use outside React components. */
export function setAdminExamSlug(slug: string): void {
  useAdminExamStore.getState().setSlug(slug);
}
