import type { ExamDefinition } from './types.js';
import { ACCENT, OLIVE, STONE } from './palettes.js';

/** PMA — Philippine Military Academy Entrance Examination (government entrance). */
export const PMA_EXAM: ExamDefinition = {
  id: 'pma',
  slug: 'pma',
  dbName: 'simtest_pma',
  category: 'government_entrance',
  name: 'PMA Entrance Exam Simulator',
  shortName: 'PMAEE',
  fullExamName: 'Philippine Military Academy Entrance Examination',
  tagline: 'Prepare for a cadetship at the Philippine Military Academy.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Verbal Ability',
      label: 'Verbal Ability',
      slug: 'verbal-ability',
      icon: '📣',
      color: 'olive',
      questions: 30,
      description: 'Grammar, vocabulary, and reading comprehension.',
      objectives: [
        'Apply correct grammar and word usage',
        'Determine word meaning, synonyms, and antonyms',
        'Solve verbal analogies and word relationships',
        'Spell words correctly and choose precise vocabulary',
        'Comprehend and interpret reading passages',
        'Express ideas clearly and precisely',
      ],
      scope: ['Grammar and usage', 'Vocabulary', 'Synonyms and antonyms', 'Analogies and word relationships', 'Spelling', 'Reading comprehension', 'Correct expression'],
    },
    {
      key: 'Mathematical Ability',
      label: 'Mathematical Ability',
      slug: 'mathematical-ability',
      icon: '🔴',
      color: 'stone',
      questions: 30,
      description: 'Arithmetic, algebra, and geometry.',
      objectives: [
        'Perform accurate operations on integers, fractions, and decimals',
        'Solve problems on ratio, proportion, and percentage',
        'Simplify and evaluate algebraic expressions',
        'Solve linear and quadratic equations and inequalities',
        'Apply properties of angles, triangles, polygons, and circles',
        'Compute perimeter, area, and volume',
        'Complete number sequences and patterns',
        'Model and solve mathematical word problems',
      ],
      scope: [
        'Arithmetic and number sense',
        'Ratio, proportion, and percentage',
        'Algebra: expressions, equations, and inequalities',
        'Plane and solid geometry',
        'Number sequences and patterns',
        'Measurement',
        'Word problems',
      ],
    },
    {
      key: 'Abstract Reasoning',
      label: 'Abstract Reasoning',
      slug: 'abstract-reasoning',
      icon: '🏆',
      color: 'olive',
      questions: 20,
      description: 'Pattern recognition and non-verbal logic.',
      objectives: [
        'Identify patterns in figures and sequences',
        'Predict the next element in a visual series',
        'Solve figural analogies and matrix problems',
        'Group and classify figures by shared properties',
        'Apply spatial visualization and mental rotation',
        'Reason logically with non-verbal information',
      ],
      scope: ['Figure sequences and series', 'Figural analogies', 'Pattern recognition', 'Matrix reasoning', 'Figure classification', 'Spatial visualization', 'Non-verbal logic'],
    },
    {
      key: 'General Information',
      label: 'General Information',
      slug: 'general-information',
      icon: '🏆',
      color: 'stone',
      questions: 20,
      description: 'Science, current events, and Philippine history.',
      objectives: [
        'Recall key facts and figures in Philippine history',
        'Explain the structure of government and the Constitution',
        'Apply basic concepts in the natural sciences',
        'Identify facts in geography and social studies',
        'Apply civic duties and constitutional principles',
        'Stay aware of national and world current events',
      ],
      scope: [
        'Philippine history',
        'Government and the 1987 Constitution',
        'Basic science',
        'Geography and social studies',
        'Civic duties and rights',
        'Current events',
        'General knowledge',
      ],
    },
  ],

  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 70,
  },

  theme: { primary: OLIVE, secondary: STONE, accent: ACCENT.amber },

  branding: {
    siteName: 'PMA Entrance Exam Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'PMAEE Simulator <noreply@simtest.uk>',
  },
  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the PMA Entrance Examination',
    heroHighlight: 'PMAEE',
    heroSubheadline: 'Timed verbal, mathematical, abstract, and general information practice to help you earn a cadetship appointment.',
    heroStats: [
      { label: 'Sections', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Time Limit', value: '3h' },
    ],
    features: [
      { icon: '♡', title: 'Aptitude simulation', description: 'Practice the aptitude sections under realistic time pressure.' },
      { icon: '🔑', title: 'Instant scoring', description: 'See your score and per-section results immediately.' },
      { icon: '🔑', title: 'Analytics', description: 'Track progress and target the areas that need work.' },
      { icon: '☯', title: 'Full explanations', description: 'Review the reasoning behind every item.' },
    ],
    faq: [
      {
        question: 'What does the PMAEE test?',
        answer:
          'The written aptitude test typically covers verbal ability, mathematical ability, abstract reasoning, and general information; the full selection also includes physical and medical assessments.',
      },
      {
        question: 'Who is eligible?',
        answer: 'Natural-born Filipino applicants within the required age range and meeting height, medical, and civil-status requirements set by the PMA.',
      },
      {
        question: 'How should I prepare?', answer: 'Focus on timed aptitude practice across all four sections and review every item you miss to build speed and accuracy.' },
      {
        question: 'Is this affiliated with the PMA or AFP?',
        answer:
          'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Philippine Military Academy or the Armed Forces of the Philippines.'
      },
    ],
  },
  seo: {
    titleSuffix: ' | PMA Entrance Exam Simulator',
    landingTitle: 'PMAEE Simulator — Practice for the PMA Entrance Examination',
    defaultDescription: 'Practice for the Philippine Military Academy Entrance Examination with realistic, timed aptitude mock tests.',
    keywords: ['PMA entrance exam reviewer', 'PMAEE reviewer', 'Philippine Military Academy exam', 'PMA practice test'],
  },
  chrome: {
    brandGlyph: '♢',
    footerTagline: 'Realistic PMA entrance aptitude practice in verbal, math, abstract, and general information — built for future cadets.',
    madeInText: 'for future cadets',
  },
}
