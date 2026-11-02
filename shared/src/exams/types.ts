import type { Difficulty } from '../types.js';

/**
 * Exam registry types.
 *
 * A single `ExamDefinition` fully describes one mock exam: its identity,
 * database, subjects, scoring config, theme palette, branding, marketing
 * home content, and SEO. The registry ({@link ../index}) exposes lookups
 * so both the client (routing / theming / home pages) and the API
 * (per-exam database routing, scoring, sampling) share one source of truth.
 */

// — Categories —

export type ExamCategory =
  | 'college_admission'
  | 'secondary_admission'
  | 'graduate_admission'
  | 'licensure'
  | 'civil_service'
  | 'government_entrance'
  | 'professional_certification'
  | 'skills_certification'
  | 'language_proficiency';

/**
 * Display order used by the hub landing page — sorted by the life stage /
 * estimated age at which each exam is typically taken, youngest first.
 */
export const EXAM_CATEGORIES: ExamCategory[] = [
  'secondary_admission', // ~12-15: junior/senior high & scholarship entrance
  'college_admission', // ~16-17: university entrance
  'government_entrance', // ~17-22: military/police/foreign-service entrance
  'graduate_admission', // ~20-22: medical, law, and graduate school
  'licensure', // ~21-24: PRC board and bar exams
  'civil_service', // ~18+: government-employment eligibility
  'professional_certification', // working professionals
  'skills_certification', // working / vocational
  'language_proficiency', // any age / ongoing
];

export const EXAM_CATEGORY_LABELS: Record<ExamCategory, string> = {
  college_admission: 'College Admission & Scholarship',
  secondary_admission: 'Secondary Admission',
  graduate_admission: 'Graduate & Postgraduate Admission',
  licensure: 'Licensure Examination',
  civil_service: 'Civil Service Examination',
  government_entrance: 'Government & Uniformed Services Entrance',
  professional_certification: 'Professional Certification',
  skills_certification: 'TESDA Skills Certification',
  language_proficiency: 'Language Proficiency',
};

export const EXAM_CATEGORY_DESCRIPTIONS: Record<ExamCategory, string> = {
  college_admission: 'University entrance and undergraduate scholarship qualifying exams.',
  secondary_admission: 'Science and specialized high school entrance exams.',
  graduate_admission: 'Admission tests for medical, law, and graduate schools.',
  licensure: 'PRC board examinations for licensed professionals.',
  civil_service: 'Eligibility exams for Philippine government employment.',
  government_entrance: 'Entrance and aptitude exams for uniformed and foreign services.',
  professional_certification: 'Industry and vendor certifications for working professionals.',
  skills_certification: 'TESDA competency-based national certificate assessments.',
  language_proficiency: 'Proficiency exams for study, work, and migration abroad.',
};

// — Theme —

export type ColorScale = {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
};

export interface ExamThemePalette {
  /** Brand color ramp — drives buttons, links, and primary accents. */
  primary: ColorScale;
  /** Supporting color ramp used for secondary UI and gradients. */
  secondary: ColorScale;
  /** Single highlight color (badges, difficulty markers). */
  accent: string;
  /** Optional font-family override for the exam. */
  fontSans?: string;
}
// — Subjects & scoring ---------------

export interface ExamSubject {
  /** Canonical key stored on question documents (e.g. "Mathematics"). */
  key: string;
  /** Human-readable label. */
  label: string;
  /** URL-friendly slug used for `/:examSlug/subjects/:subjectSlug`. */
  slug: string;
  /** Emoji or short glyph shown in chips and cards. */
  icon: string;
  /** Tailwind-ish color name for subject chips. */
  color: string;
  /** Number of questions for this subject in a full exam. */
  questions: number;
  /**
    * Official content-domain weighting as a percentage (0-100), from the
    * exam's official guide. When set, the weighting is shown on the subject
    * page instead of a raw question count.
    */
  weightPercentage?: number;
  /** Optional per-subject time limit in minutes. */
  timeLimit?: number;
  /** Optional marketing / SEO description for the subject page. */
  description?: string;
  /** Learning objectives for this subject (subject-level content). */
  objectives?: string[];
  /**
    * Task statements for this content domain, following the certification's
    * official exam guide (Domain → Task Statements). When present, the subject
    * page shows Task statements + Objectives instead of Objectives + Scope.
    */
  tasks?: string[];
  /** Scope / topic coverage for this subject (subject-level content). */
  scope?: string[];
  /**
    * Representative practice questions shown on the subject landing page to
    * give visitors a preview of the item format. Optional; the sample-question
    * section is only rendered when at least one is present.
    */
  sampleQuestions?: ExamSampleQuestion[];
}

/** A representative practice question previewed on subject landing pages. */

export interface ExamSampleQuestion {
  /** The question stem. */
  question: string;
  /** Answer choices (2-5 options). */
  options: string[];
  /** Zero-based index of the correct option in {@link options}. */
  correctIndex: number;
  /** Short explanation revealed alongside the answer. */
  explanation: string;
}

export type DifficultyMix = Record<Difficulty, number>;

export interface ExamConfig {
  totalQuestions: number;
  difficultyMix: DifficultyMix;
  /** Full-exam time limit in minutes. */
  timeLimit: number;
  /** Passing percentage (0-100). */
  passingPercentage: number;
}

// — Home / marketing content ---------------

export interface ExamFaqItem {
  question: string;
  answer: string;
}

export interface ExamFeature {
  title: string;
  description: string;
  icon?: string;
}

export interface ExamHomeStat {
  label: string;
  value: string;
}

export interface ExamHomeContent {
  badge?: string;
  heroHeadline: string;
  /** Emphasized word rendered with the brand gradient (e.g. "UPCAT"). */
  heroHighlight?: string;
  heroSubheadline: string;
  heroStats?: ExamHomeStat[];
  features?: ExamFeature[];
  faq?: ExamFaqItem[];
}

// — Per-exam chrome (header / footer) ----------------
/** A single header navigation link. */

export interface ExamChromeNavItem {
  label: string;
  /**
    * Where the link points. A value starting with "#" is treated as a hash on
    * the exam home; any other value is appended to the exam base
    * (e.g. "/terms" -> "/slug/terms", "" -> "/slug"). */
    to: string;
    /** Match exactly for the active-link indicator. */
    exact?: boolean;
}
/** A single footer link. */
export interface ExamChromeFooterLink {
  label: string;
  /** Appended to the exam base unless it starts with "/" + a global path. */
  to: string;
}

/** An extra footer column rendered after the default columns. */
export interface ExamChromeFooterColumn {
  heading: string;
  links: ExamChromeFooterLink[];
}

/**
 * Optional per-exam overrides for the exam-scoped header and footer. Every
 * field is optional; anything omitted falls back to values derived from the
 * {@link ExamDefinition} (brand, subjects, disclaimer, etc.). Each exam also
 * has its own header/footer React module, so this config covers the common
 * content model while bespoke components can diverge freely.
 */
export interface ExamChromeConfig {
  /** Header brand text; defaults to `${shortName} Sim`. */
  brandLabel?: string;
  /** Footer brand glyph/emoji; defaults to "❶". */
  brandGlyph?: string;
  /** Override the header primary navigation items. */
  headerNav?: ExamChromeNavItem[];
  /** Override the footer tagline paragraph. */
  footerTagline?: string;
  /** Override the footer non-affiliation disclaimer. */
  footerDisclaimer?: string;
  /** Extra footer columns rendered after the default ones. */
  footerColumns?: ExamChromeFooterColumn[];
  /** Footer "Made with ❤ ..." location text; defaults to "in the Philippines". */
  madeInText?: string;
}

// — Branding & SEO

export interface ExamBranding {
  siteName: string;
  siteUrl: string;
  emailFrom: string;
  supportEmail?: string;
  social?: { facebook?: string; twitter?: string };
}

export interface ExamSeo {
  /** Appended to page titles, e.g. " | UPCAT Simulator". */
  titleSuffix: string;
  landingTitle: string;
  defaultDescription: string;
  keywords: string[];
}

// — The definition

export interface ExamDefinition {
  id: string;
  /** URL slug — the first path segment, e.g. "upcat". */
  slug: string;
  /** MongoDB database name for this exam's content and attempts. */
  dbName: string;
  category: ExamCategory;
  /** Product name, e.g. "UPCAT Simulator". */
  name: string;
  /** Short brand token, e.g. "UPCAT". */
  shortName: string;
  /** Official exam name spelled out. */
  fullExamName: string;
  tagline: string;
  /**
   * True only for exams with real seeded content. Stub exams are shown in
   * the hub (to demonstrate multi-exam theming) but flagged "coming soon".
   */
  isFullyImplemented: boolean;
  subjects: ExamSubject[];
  examConfig: ExamConfig;
  /**
   * How this exam refers to its subject areas in the UI. Certifications and
   * many licensure exams call them "content domains" per their official
   * guide. Defaults to Subject / Subjects when omitted.
   */
  subjectNoun?: { singular: string; plural: string };
  /**
   * Exam-wide learning objectives. Used on subject pages for exams whose
   * objectives are defined at the exam level rather than per subject.
   */
  objectives?: string[];
  /** Exam-wide scope / coverage, for exams defined at the exam level. */
  scope?: string[];
  theme: ExamThemePalette;
  branding: ExamBranding;
  home: ExamHomeContent;
  seo: ExamSeo;
  /** Optional per-exam header/footer content overrides. */
  chrome?: ExamChromeConfig;
}
