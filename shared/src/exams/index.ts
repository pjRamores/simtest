import { type ExamCategory, EXAM_CATEGORIES, type ExamDefinition, type ExamSubject } from './types.js';
import { UPCAT_EXAM } from './upcat.js';
import { PSHS_NCE_EXAM } from './pshs-nce.js';
import { NMAT_EXAM } from './nmat.js';
import { LET_EXAM } from './let.js';
import { CSC_EXAM } from './csc.js';
import { NAPOLCOM_EXAM } from './napolcom.js';
import { AWS_CCP_EXAM } from './aws-ccp.js';
import { TESDA_BOOKKEEPING_EXAM } from './tesda-bookkeeping.js';
import { JLPT_EXAM } from './jlpt.js';
import { ACET_EXAM } from './acet.js';
 import { DOST_SEI_EXAM } from './dost-sei.js';
import { LAE_EXAM } from './lae.js';
import { NLE_EXAM } from './nle.js';
import { CSE_SUBPROF_EXAM } from './cse-subprofessional.js';
import { PMA_EXAM } from './pma.js';
import { AZURE_FUNDAMENTALS_EXAM } from './azure-az900.js';
import { TESDA_CSS_EXAM } from './tesda-css.js';
import { IELTS_EXAM } from './ielts.js';
import { EXTRA_EXAMS } from './extras.js';

export * from './types.js';
export * from './palettes.js';
export * from './tokens.js';
export * from './sampleQuestions.js';
export * from './templates.js';

 /** The default exam served when no slug context is available. */
export const DEFAULT_EXAM_SLUG = 'upcat';

/**
 * Generic platform branding used on the hub (`/`) and global pages when no
 * specific exam is in context. Exam-scoped chrome uses the exam's own
 * `name` / `branding` instead.
 */
export const HUB_BRAND = {
  name: 'SimTest',
  shortName: 'SimTest',
  tagline: 'Realistic practice exams for students and professionals — college admission, licensure, civil service, certifications, and more.',
  disclaimer: 'An independent study platform. Not affiliated with, endorsed by, or connected to any official examination body.',
};

/** Ordered list of every registered exam, grouped by category display order. */
export const EXAM_LIST: ExamDefinition[] = [
  // College admission
  UPCAT_EXAM,
  ACET_EXAM,
  // Secondary & scholarship admission
  PSHS_NCE_EXAM,
  // Graduate & postgraduate admission
  NMAT_EXAM,
  LAE_EXAM,
  // Licensure
  LET_EXAM,
  NLE_EXAM,
  // Civil service
  CSC_EXAM,
  CSE_SUBPROF_EXAM,
  // Government & uniformed services entrance
  NAPOLCOM_EXAM,
  PMA_EXAM,
  // Professional certification
  AWS_CCP_EXAM,
  AZURE_FUNDAMENTALS_EXAM,
  // TESDA skills certification
  TESDA_BOOKKEEPING_EXAM,
  TESDA_CSS_EXAM,
  // Language proficiency
  JLPT_EXAM,
  IELTS_EXAM,
  // Extended catalog (all remaining exam types per category)
  ...EXTRA_EXAMS,
  // Rendered last within “College Admission & Scholarship”
  DOST_SEI_EXAM,
];

 /** Registry keyed by slug. */
export const EXAMS: Record<string, ExamDefinition> = Object.fromEntries(EXAM_LIST.map((exam) => [exam.slug, exam]));

/** All exam definitions, in display order. */
export function listExams(): ExamDefinition[] {
  return EXAM_LIST.filter((exam) => exam.isFullyImplemented);
}

/**
 * Only exams that have real seeded content (excludes "coming soon" stubs).
 */
export function listImplementedExams(): ExamDefinition[] {
  return EXAM_LIST.filter((exam) => exam.isFullyImplemented);
}

/** Look up an exam by slug, or `undefined` if unknown. */
export function getExam(slug: string | null | undefined): ExamDefinition | undefined {
  if (!slug) return undefined;
  return EXAMS[slug];
}


/** Look up an exam by slug, throwing if it is not registered. */
export function requireExam(slug: string): ExamDefinition {
  const exam = EXAMS[slug];
  if (!exam) throw new Error(`Unknown exam slug: ${slug}`);
  return exam;
}

/** True when the slug maps to a registered exam. */
export function isValidExamSlug(slug: string | null | undefined): boolean {
  return !!slug && slug in EXAMS;
}
/**
 A set of admin-disabled exam slugs and/or categories. */
export interface ExamVisibilityFilter {
  disabledSlugs?: string[];
  disabledCategories?: string[];
  /** Slugs an admin tagged "coming soon" (still listed, but locked). */
  comingSoonSlugs?: string[];
}

/**
 * True when an exam is hidden from the public catalog because its slug or its
 * whole category has been disabled by an admin.
 */
export function isExamHidden(exam: ExamDefinition, filter?: ExamVisibilityFilter | null): boolean {
  if (!filter) return false;
  if (filter.disabledSlugs?.includes(exam.slug)) return true;
  if (filter.disabledCategories?.includes(exam.category)) return true;
  return false;
}

/**
 * True when an exam should present its "coming soon" (locked) state. This is
 * controlled entirely by the admin `comingSoonSlugs` list, so admins can flip
 * any exam on or off at runtime — independent of the static `isFullyImplemented`
 * build flag (which is only a dev/authoring marker).
 */
export function isExamComingSoon(exam: ExamDefinition, filter?: ExamVisibilityFilter | null): boolean {
  return !!filter?.comingSoonSlugs?.includes(exam.slug);
}

/** True when a category has been disabled by an admin. */
export function isCategoryHidden(category: ExamCategory, filter?: ExamVisibilityFilter | null): boolean {
  return !!filter?.disabledCategories?.includes(category);
}

/** All exams that are visible given the admin visibility filter. */
export function listVisibleExams(filter?: ExamVisibilityFilter | null): ExamDefinition[] {
  return EXAM_LIST.filter((exam) => !isExamHidden(exam, filter));
}

/**
 * Provider grouping order for the professional-certification catalog, so each
 * vendor's exams (AWS, Azure, Google, ...) render next to each other.
 */
const CERT_PROVIDER_ORDER = ['aws', 'azure', 'google', 'oracle', 'comptia', 'cisco', 'ibm', 'nvidia', 'databricks', 'hashicorp', 'cncf', 'neutral'];

function certProviderRank(slug: string): number {
  const provider = slug.startsWith('aws-')
    ? 'aws'
    : slug.startsWith('azure-')
    ? 'azure'
    : slug.startsWith('gcp-')
    ? 'google'
    : slug.startsWith('oci-') || slug.startsWith('oracle-')
      ? 'oracle'
      : slug.startsWith('comptia-')
      ? 'comptia'
      : slug.startsWith('cisco-')
      ? 'cisco'
      : slug.startsWith('ibm-')
      ? 'ibm'
      : slug.startsWith('nvidia-')
      ? 'nvidia'
      : slug.startsWith('databricks-')
      ? 'databricks'
      : slug.startsWith('hashicorp-')
      ? 'hashicorp'
      : slug.startsWith('cncf-')
      ? 'cncf'
      : 'neutral';
  return CERT_PROVIDER_ORDER.indexOf(provider);
}

/**
 * Exams grouped by category, in category and exam display order. Pass an
 * {@link ExamVisibilityFilter} to omit admin-disabled exams and categories.
 * Professional certifications are additionally grouped by provider.
 */
export function listExamsByCategory(filter?: ExamVisibilityFilter | null): { category: ExamCategory; exams: ExamDefinition[] }[] {
  return EXAM_CATEGORIES.filter((category) => !isCategoryHidden(category, filter))
    .map((category) => {
      let exams = EXAM_LIST.filter((exam) => exam.category === category && !isExamHidden(exam, filter));
      if (category === 'professional_certification') {
        exams = [...exams].sort((a, b) => certProviderRank(a.slug) - certProviderRank(b.slug));
      }
      return { category, exams };
    })
    .filter((group) => group.exams.length > 0);
}

/** Subjects for the given exam slug (empty array if unknown). */
export function getExamSubjects(slug: string): ExamSubject[] {
  return getExam(slug)?.subjects ?? [];
}

/** Canonical subject keys for the given exam slug. */
export function getExamSubjectKeys(slug: string): string[] {
  return getExamSubjects(slug).map((subject) => subject.key);
}

/** Question-count distribution keyed by subject for the given exam slug. */
export function getExamDistribution(slug: string): Record<string, number> {
  return Object.fromEntries(getExamSubjects(slug).map((subject) => [subject.key, subject.questions]));
}

/** MongoDB database name for the given exam slug. */
export function getExamDbName(slug: string): string {
  return requireExam(slug).dbName;
}
