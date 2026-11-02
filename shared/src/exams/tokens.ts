import type { ExamDefinition } from './types.js';

/**
 * Exam content tokens.
 *
 * Help/onboarding content stored in the database uses these `{{token}}`
 * placeholders so a single seeded default set auto-brands to whichever exam 
 * serves it. Tokens are resolved when content is served to reviewees (API) or 
 * baked into an exam's static help snapshot at publish time. Admin editors see 
 * the raw tokens so authors can keep content exam-portable.
 */
export const EXAM_TOKENS = {
  '{{examName}}': (exam: ExamDefinition) => exam.name,
  '{{examShort}}': (exam: ExamDefinition) => exam.shortName,
  '{{examFullName}}': (exam: ExamDefinition) => exam.fullExamName,
  '{{examTagline}}': (exam: ExamDefinition) => exam.tagline,
  '{{examSlug}}': (exam: ExamDefinition) => exam.slug,
} as const;

/** Replace every {@link EXAM_TOKENS} placeholder in a string for the given exam. */
export function resolveExamTokens(text: string, exam: ExamDefinition): string {
  let out = text;
  for (const [token, get] of Object.entries(EXAM_TOKENS)) {
    if (out.includes(token)) {
      out = out.split(token).join(get(exexam));
    }
  }
  return out;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively resolve exam tokens in every string reachable from `value`
 * (strings, arrays, and plain objects). Non-plain objects (Date, ObjectId, 
 * etc.) are returned untouched. Returns a new structure; the input is not 
 * mutated.
 */
export function resolveExamTokensDeep<T>(value: T, exam: ExamDefinition): T {
  if (typeof value === 'string') {
    return resolveExamTokens(value, exam) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => resolveExamTokensDeep(item, exam)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = resolveExamTokensDeep(item, exam);
    }
    return out as T;
  }
  return value;
}
