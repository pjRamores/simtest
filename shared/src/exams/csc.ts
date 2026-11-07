import type { ExamDefinition } from './types.js';
import { ACCENT, BLUE, INDIGO } from './palettes.js';

/** CSC — stub exam for the Civil Service Examination category. */
export const CSC_EXAM: ExamDefinition = {
  id: 'csc',
  slug: 'csc',
  dbName: 'simtest_csc',
  category: 'civil_service',
  name: 'Civil Service Exam Simulator',
  shortName: 'CSC',
  fullExamName: 'Civil Service Examination — Career Service Professional',
  tagline: 'Earn your civil service eligibility.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Numerical Ability',
      label: 'Numerical Ability',
      slug: 'numerical-ability',
      icon: '■',
      color: 'indigo',
      questions: 25,
      objectives: [
        'Perform accurate operations on whole numbers, fractions, and decimals',
        'Solve word problems on rates, ratios, and percentages',
        'Apply basic algebra to solve equations',
        'Complete number sequences and identify patterns',
        'Interpret data from tables, charts, and graphs',
        'Solve problems involving measurement and geometry',
      ],
      scope: [
        'Basic operations',
        'Fractions, decimals, and percentages',
        'Ratio and proportion',
        'Basic algebra',
        'Number sequences and patterns',
        'Measurement and geometry',
        'Data interpretation',
        'Word problems',
      ],
    },
    {
      key: 'Verbal Ability',
      label: 'Verbal Ability',
      slug: 'verbal-ability',
      icon: '□',
      color: 'blue',
      questions: 25,
      objectives: [
        'Apply correct grammar and word usage',
        'Spell words correctly and choose precise vocabulary',
        'Determine word meaning, synonyms, and antonyms',
        'Solve verbal analogies and word relationships',
        'Organize sentences into coherent paragraphs',
        'Comprehend and interpret reading passages',
        'Identify main ideas, details, and inferences',
      ],
      scope: [
        'Grammar and correct usage',
        'Spelling',
        'Vocabulary',
        'Synonyms and antonyms',
        'Analogies and word relationships',
        'Paragraph organization',
        'Reading comprehension',
      ],
    },
    {
      key: 'Analytical Ability',
      label: 'Analytical Ability',
      slug: 'analytical-ability',
      icon: '◡',
      color: 'violet',
      questions: 25,
      objectives: [
        'Draw logical conclusions from given statements',
        'Identify assumptions and valid inferences',
        'Solve word association and relationship problems',
        'Apply figural and abstract reasoning',
        'Analyze data to reach sound conclusions',
        'Reason through problems systematically',
      ],
      scope: ['Logic and inference', 'Assumptions and conclusions', 'Word association', 'Figural and abstract reasoning', 'Data analysis', 'Problem solving'],
    },
    {
      key: 'General Information',
      label: 'General Information',
      slug: 'general-information',
      icon: '◡',
      color: 'sky',
      questions: 25,
      objectives: [
        'Recall key provisions of the 1987 Philippine Constitution',
        'Apply the Code of Conduct for public officials (RA 6713)', 
        'Identify principles of peace, human rights, and good governance',
        'Explain environmental management and protection concepts',
        'Recall facts in Philippine history and government',
        'Stay aware of Philippine current events and issues',
      ],
      scope: [
        '1987 Philippine Constitution',
        'Code of Conduct and Ethical Standards (RA 6713)', 
        'Peace and human rights',
        'Good governance and accountability',
        'Environmental management and protection',
        'Philippine history and government',
        'Current events',
      ],
    },
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 80,
  },
  theme: { primary: INDIGO, secondary: BLUE, accent: ACCENT.amber },
  branding: {
    siteName: 'Civil Service Exam Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'Civil Service Exam Simulator <noreply@simtest.uk>',
  },
  home: {
    badge: 'Coming soon',
    heroHeadline: 'Practice for the Civil Service Examination',
    heroHighlight: 'CSE',
    heroSubheadline: 'Timed drills across numerical, verbal, analytical, and general information to secure your CS eligibility.',
    heroStats: [
      { label: 'Sections', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Passing', value: '80%' },
    ],
    features: [
      { icon: '', title: 'Realistic simulation', description: 'Timed practice across numerical, verbal, analytical, and general information.' },
      { icon: '', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
      { icon: '', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
      { icon: '', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
    ],
    faq: [
      {
        question: 'What is the Professional level?',
        answer: 'The Professional level qualifies you for second-level government positions and covers more complex items than Subprofessional.',
      },
      {
        question: 'What score do I need to pass?', 
        answer: 'A general rating of 80% is typically required; confirm with the Civil Service Commission.' 
      },
      {
        question: 'Is this affiliated with the CSC?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Civil Service Commission.'
      },
    ],
  },
  seo: {
    titleSuffix: ' | Civil Service Exam Simulator',
    landingTitle: 'Civil Service Exam Simulator – CSE Professional Reviewer',
    defaultDescription: 'Prepare for the Civil Service Examination with realistic professional-level practice tests.',
    keywords: ['civil service exam reviewer', 'CSE practice test', 'CSC eligibility reviewer'],
  },
  chrome: {
    brandGlyph: '🏆',
    footerTagline: 'Realistic Civil Service Exam practice across numerical, verbal, analytical, and general information – built to help you earn your eligibility.',
  }
};
