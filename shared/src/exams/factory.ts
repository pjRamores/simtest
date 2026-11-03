import type { ExamCategory, ExamDefinition, ExamFaqItem, ExamFeature, ExamHomeStat, ExamSubject } from './types.js';
import { accentFromHue, makeScale } from './palettes.js';

/**
 * Compact input for {@link defineExam}. Covers the fields that differ per
 * exam; the factory fills the rest (ids, db name, branding, SEO, theme ramps)
 * with sensible defaults so the long tail of exams stays concise.
 */
export interface ExamSpec {
  slug: string;
  shortName: string;
  name: string;
  fullExamName: string;
  category: ExamCategory;
  tagline: string;
  /** Base hue (0-360) - drives the generated primary/secondary/accent theme. */
  hue: number;
  /** Optional secondary hue; defaults to `hue + 24`. */
  secondaryHue?: number;
  /** Footer brand glyph / emoji. */
  glyph: string;
  subjects: ExamSubject[];
  /** Full-exam time limit in minutes. */
  timeLimit: number;
  passingPercentage: number;
  /** UI label for subject areas (e.g. Domain/Domains); defaults to Subject/Subjects. */
  subjectNoun?: { singular: string; plural: string };
  /** Exam-wide learning objectives (for exams defined at the exam level). */
  objectives?: string[];
  /** Exam-wide scope / coverage (for exams defined at the exam level). */
  scope?: string[];
  /** Defaults to the sum of subject question counts. */
  totalQuestions?: number;
  difficultyMix?: { easy: number; medium: number; hard: number; very_hard: number };
  heroHeadline: string;
  heroHighlight: string;
  heroSubheadline: string;
  heroStats?: ExamHomeStat[];
  keywords: string[];
  footerTagline: string;
  madeInText?: string;
  features?: ExamFeature[];
  faq?: ExamFaqItem[];
}

const DEFAULT_MIX = { easy: 25, medium: 40, hard: 25, very_hard: 10 };

/** Build a full {@link ExamDefinition} from a compact {@link ExamSpec}. */
export function defineExam(spec: ExamSpec): ExamDefinition {
  const totalQuestions = spec.totalQuestions ?? spec.subjects.reduce((sum, s) => sum + s.questions, 0);

  return {
    id: spec.slug,
    slug: spec.slug,
    dbName: `simtest_${spec.slug.replace(/-/g, '_')}`,
    category: spec.category,
    name: spec.name,
    shortName: spec.shortName,
    fullExamName: spec.fullExamName,
    tagline: spec.tagline,
    isFullyImplemented: false,
    subjects: spec.subjects,
    ...(spec.subjectNoun ? { subjectNoun: spec.subjectNoun } : {}),
    ...(spec.objectives ? { objectives: spec.objectives } : {}),
    ...(spec.scope ? { scope: spec.scope } : {}),
    examConfig: {
      totalQuestions,
      difficultyMix: spec.difficultyMix ?? DEFAULT_MIX,
      timeLimit: spec.timeLimit,
      passingPercentage: spec.passingPercentage,
    },
    theme: {
      primary: makeScale(spec.hue),
      secondary: makeScale(spec.secondaryHue ?? spec.hue + 24),
      accent: accentFromHue(spec.hue),
    },
    branding: {
      siteName: spec.name,
      siteUrl: 'https://www.simtest.uk',
      emailFrom: `${spec.shortName} Simulator <noreply@simtest.uk>`,
    },
    home: {
      badge: 'Coming soon',
      heroHeadline: spec.heroHeadline,
      ...(spec.heroHighlight ? { heroHighlight: spec.heroHighlight } : {}),
      heroSubheadline: spec.heroSubheadline,
      ...(spec.heroStats ? { heroStats: spec.heroStats } : {}),
      ...(spec.features ? { features: spec.features } : {}),
      ...(spec.faq ? { faq: spec.faq } : {}),
    },
    seo: {
      titleSuffix: ` ${spec.name}`,
      landingTitle: `${spec.name} - Practice for the ${spec.fullExamName}`,
      defaultDescription: `Practice for the ${spec.fullExamName} with realistic, timed mock exams and instant scoring.`,
      keywords: spec.keywords,
    },
    chrome: {
      brandGlyph: spec.glyph,
      footerTagline: spec.footerTagline,
      ...(spec.madeInText ? { madeInText: spec.madeInText } : {}),
    },
  };
}
/** Convenience for building a subject with minimal boilerplate. */
export function subject(key: string, icon: string, color: string, questions: number, description?: string, weightPercentage?: number): ExamSubject {
    return {
        key,
        label: key,
        slug: key
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-)$/g, ''),
        icon,
        color,
        questions,
        ...(description ? { description } : {}),
        ...(weightPercentage != null ? { weightPercentage } : {}),
    };
}
