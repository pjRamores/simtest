import { DEFAULT_EXAM_SLUG, isValidExamSlug } from '@simtest/shared';
import type { Db } from 'mongodb';
import { getExamDb } from './db.js';

/**
 * Resolves the target exam for a request.
 *
 * The client sends the active exam slug in the `X-Exam-Slug` header (see the
 * axios interceptor). Unknown/missing slugs fall back to the default exam so
 * legacy or non-exam-aware clients keep working.
 */

type HeaderBag = { headers?: Record<string, string | string[] | undefined> };

export function getExamSlug(req: HeaderBag): string {
  const raw = req?.headers?.['x-exam-slug'];
  const slug = Array.isArray(raw) ? raw[0] : raw;
  return slug && isValidExamSlug(slug) ? slug : DEFAULT_EXAM_SLUG;
}

/**
 * Like {@link getExamSlug} but returns `null` when the request carries no
 * valid `X-Exam-Slug` header (no default fallback). Used where the absence of
 * an exam context is meaningful — e.g. login only awards XP when the user
 * signed in from an exam-scoped context.
 */
export function getOptionalExamSlug(req: HeaderBag): string | null {
  const raw = req?.headers?.['x-exam-slug'];
  const slug = Array.isArray(raw) ? raw[0] : raw;
  return slug && isValidExamSlug(slug) ? slug : null;
}

/** The MongoDB database for the exam targeted by this request. */
export function getExamDbForRequest(req: HeaderBag): Promise<Db> {
  return getExamDb(getExamSlug(req));
}
