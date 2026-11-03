import type { ExamDefinition } from './types.js';
import { ACCENT, BLUE, SLATE } from './palettes.js';

/** NAPOLCOM - stub exam for the Government & Uniformed Services Entrance category. */
export const NAPOLCOM_EXAM: ExamDefinition = {
  id: 'napolcom',
  slug: 'napolcom',
  dbName: 'simtest_napolcom',
  category: 'government_entreprise',
  name: 'NAPOLCOM Exam Simulator',
  shortName: 'NAPOLCOM',
  fullExamName: 'National Police Commission Entrance Examination',
  tagline: 'Prepare for a career in the Philippine National Police.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Verbal Ability',
      label: 'Verbal Ability',
      slug: 'verbal-ability',
      icon: '☑',
      color: 'slate',
      questions: 30,
      objectives: [
        'Apply correct grammar and word usage',
        'Determine word meaning, synonyms, and antonyms',
        'Solve verbal analogies and word relationships',
        'Spell words correctly and choose precise vocabulary',
        'Comprehend and interpret reading passages',
        'Communicate ideas clearly and correctly',
      ],
      scope: ['Grammar and usage', 'Vocabulary', 'Synonyms and antonyms', 'Analogies and word relationships', 'Spelling', 'Reading comprehension', 'Correct expression'],
    },
    {
      key: 'Numerical Ability',
      label: 'Numerical Ability',
      slug: 'numerical-ability',
      icon: '🔴',
      color: 'blue',
      questions: 30,
      objectives: [
        'Perform accurate operations on whole numbers, fractions, and decimals',
        'Solve practical numerical word problems',
        'Apply ratio, proportion, and percentage',
        'Complete number sequences and identify patterns',
        'Interpret data from tables, charts, and graphs',
        'Apply basic algebra and measurement',
      ],
      scope: [
        'Basic operations',
        'Fractions, decimals, and percentages',
        'Ratio and proportion',
        'Number sequences and patterns',
        'Basic algebra and measurement',
        'Data interpretation',
        'Word problems',
      ],
    },
    {
      key: 'Logical Reasoning',
      label: 'Logical Reasoning',
      slug: 'logical-reasoning',
      icon: '❤',
      color: 'indigo',
      questions: 20,
      objectives: [
        'Draw valid conclusions from given statements',
        'Identify assumptions and logical relationships',
        'Solve analogies and pattern-based problems',
        'Apply figural and abstract reasoning',
        'Evaluate arguments for sound reasoning',
        'Reason through problems systematically',
      ],
      scope: [
        'Logic and inference',
        'Assumptions and conclusions',
        'Analogies',
        'Pattern and sequence reasoning',
        'Figural and abstract reasoning',
        'Argument evaluation',
        'Problem solving',
      ],
    },
    {
      key: 'General Knowledge',
      label: 'General Knowledge',
      slug: 'general-knowledge',
      icon: '🔴',
      color: 'sky',
      questions: 20,
      objectives: [
        'Recall key provisions of the 1987 Philippine Constitution',
        'Identify PNP organization, mandate, and relevant laws',
        'Apply knowledge of peace, order, and public safety',
        'Recall facts in Philippine history and government',
        'Explain basic criminal justice and law enforcement concepts',
        'Stay aware of Philippine and world current events',
      ],
      scope: [
        '1987 Philippine Constitution',
        'PNP laws, organization, and mandate',
        'Peace, order, and public safety',
        'Criminal justice and law enforcement',
        'Philippine history and government',
        'Current events',
      ],
    }
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 150,
    passingPercentage: 80,
  },

  theme: { primary: SLATE, secondary: BLUE, accent: ACCENT.amber },

  branding: {
    siteName: 'NAPOLCOM Exam Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'NAPOLCOM Exam Simulator <noreply@simtest.uk>',
  },

  home: {
    badge: 'Coming soon',
    heroHeadline: 'Practice for the NAPOLCOM Entrance Examination',
    heroHighlight: 'NAPOLCOM',
    heroSubheadline: 'Build verbal, numerical, logical, and general knowledge skills for the PNP entrance exam.',
    heroStats: [
      { label: 'Sections', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Passing', value: '80%' },
    ],
    features: [
      { icon: '🟢', title: 'Realistic simulation', description: 'Timed aptitude practice for the PNP entrance examination.' },
      { icon: '🟡', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
      { icon: '🟡', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
      { icon: '🟡', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
    ],
    faq: [
      {
        question: 'What does the NAPOLCOM exam cover?',
        answer: 'It assesses verbal, numerical, and logical/analytical ability plus general information relevant to police service.',
      },
      {
        question: 'Who should take it?', answer: 'Applicants seeking eligibility for entry into the Philippine National Police.' },
      {
        question: 'Is this affiliated with NAPOLCOM?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the National Police Commission or the PNP.' },
    ],
  },

  seo: {
    titleSuffix: ' | NAPOLCOM Exam Simulator',
    landingTitle: 'NAPOLCOM Exam Simulator — PNP Entrance Exam Reviewer',
    defaultDescription: 'Prepare for the NAPOLCOM PNP entrance examination with realistic aptitude practice tests.',
    keywords: ['NAPOLCOM reviewer', 'PNP entrance exam', 'NAPOLCOM practice test'],
  },

  chrome: {
    brandGlyph: '🟢',
    footerTagline: 'Timed NAPOLCOM entrance practice with instant scoring and analytics — built to help future officers prepare for a career in the PNP.',
  },
};
