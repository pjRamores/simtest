import type { ExamDefinition } from './types.js';
import { ACCENT, PLUM, VIOLET } from './palettes.js';

/** LAE – Law Aptitude Examination (graduate admission). */
export const LAE_EXAM: ExamDefinition = {
  id: 'lae',
  slug: 'lae',
  dbName: 'simtest_lae',
  category: 'graduate_admission',
  name: 'Law Aptitude Exam Simulator',
  shortName: 'LAE',
  fullExamName: 'Law Aptitude Examination',
  tagline: 'Sharpen the reasoning and reading law school demands.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Verbal Reasoning',
      label: 'Verbal Reasoning',
      slug: 'verbal-reasoning',
      icon: '',
      color: 'plum',
      questions: 25,
      description: 'Analogies, logic, and precise language use.',
      objectives: [
        'Solve analogies and identify word relationships',
        'Determine word meaning and precise usage in context',
        'Distinguish synonyms, antonyms, and shades of meaning',
        'Complete sentences with logically consistent words',
        'Detect flaws and inconsistencies in verbal arguments',
        'Reason logically with written statements',
      ],
      scope: ['Analogies', 'Vocabulary precision', 'Synonyms and antonyms', 'Sentence completion', 'Sentence logic', 'Verbal relationships', 'Language usage'],
    },
    {
      key: 'Reading Comprehension',
      label: 'Reading Comprehension',
      slug: 'reading-comprehension',
      icon: '',
      color: 'violet',
      questions: 25,
      description: 'Dense passages with inference and argument analysis.',
      objectives: [
        'Identify the main thesis and supporting arguments',
        'Locate and interpret specific details in dense passages',
        'Draw inferences and logical conclusions',
        'Analyze argument structure and reasoning',
        "Evaluate the author's assumptions, tone, and purpose",
        'Determine word and phrase meaning in context',
        'Compare and apply ideas across a passage',
      ],
      scope: [
        'Main idea and thesis',
        'Supporting details',
        'Inference and conclusion',
        'Argument analysis',
        "Author's assumptions and purpose",
        'Tone and attitude',
        'Vocabulary in context',
        'Dense passage reading',
      ],
    },
    {
      key: 'Quantitative Reasoning',
      label: 'Quantitative Reasoning',
      slug: 'quantitative-reasoning',
      icon: '',
      color: 'purple',
      questions: 25,
      description: 'Data sufficiency and numerical logic.',
      objectives: [
        'Judge whether given data is sufficient to solve a problem',
        'Apply numerical logic to quantitative questions',
        'Solve arithmetic and algebra word problems',
        'Apply ratio, proportion, and percentage reasoning',
        'Interpret data from tables, charts, and graphs',
        'Reason with basic statistics and probability',
      ],
      scope: [
        'Data sufficiency',
        'Numerical logic',
        'Arithmetic and algebra',
        'Ratio, proportion, and percentage',
        'Data interpretation',
        'Statistics and probability',
        'Problem solving',
      ],
    },
    {
      key: 'Logical Reasoning',
      label: 'Logical Reasoning',
      slug: 'logical-reasoning',
      icon: '',
      color: 'fuchsia',
      questions: 25,
      description: 'Argument structure, assumptions, and inference.',
      objectives: [
        'Identify premises, conclusions, and assumptions',
        'Evaluate the validity and strength of arguments',
        'Draw valid inferences from given statements',
        'Recognize logical fallacies and flawed reasoning',
        'Strengthen or weaken an argument with new evidence',
        'Apply deductive and conditional reasoning',
      ],
      scope: ['Argument structure', 'Assumptions', 'Inference', 'Strengthen and weaken', 'Logical fallacies', 'Deductive reasoning', 'Conditional reasoning'],
    },
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 20, medium: 40, hard: 30, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 65,
  },
  theme: { primary: PLUM, secondary: VIOLET, accent: ACCENT.gold },
  branding: {
    siteName: 'Law Aptitude Exam Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'LAE Simulator <noreply@simtest.uk>',
  },
  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the Law Aptitude Examination',
    heroHighlight: 'LAE',
    heroSubheadline: 'Timed verbal, reading, quantitative, and logical reasoning practice to build the analytical edge law school requires.',
    heroStats: [
      { label: 'Sections', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Time Limit', value: '3h' },
    ],
    features: [
      { icon: '⚙', title: 'Exam-style reasoning', description: 'Practice dense passages and logic items under timed conditions.' },
      { icon: '♣', title: 'Instant scoring', description: 'See your score and per-section breakdown right away.' },
      { icon: '🔬', title: 'Analytics', description: 'Track progress and pinpoint the reasoning skills to sharpen.' },
      { icon: '☒', title: 'Detailed review', description: 'Understand the rationale behind every answer.' },
    ],
    faq: [
      {
        question: 'What does a Law Aptitude Examination test?',
        answer: 'It typically measures verbal reasoning, reading comprehension, quantitative reasoning, and logical/analytical reasoning rather than legal knowledge.',
      },
      {
        question: 'How should I prepare?', answer: 'Prioritize timed reading and logic practice, and review the reasoning behind every question you miss to build consistency.' 
      },
      {
        question: 'Is this affiliated with any law school?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to any university or its law aptitude examination.',
      },
      {
        question: 'How is scoring handled?', answer: 'Each mock reports raw section scores and an overall percentage, with analytics tracking your improvement over time.'
      },
    ],
  },
  seo: {
    titleSuffix: ' | Law Aptitude Exam Simulator',
    landingTitle: 'LAE Simulator — Practice for the Law Aptitude Examination',
    defaultDescription: 'Practice for law school aptitude exams with realistic, timed mock tests in verbal, reading, quantitative, and logical reasoning.',
    keywords: ['law aptitude exam reviewer', 'LAE reviewer', 'law school entrance exam', 'LAE practice test'],
  },
  chrome: {
    brandGlyph: '♣',
    footerTagline: 'Realistic Law Aptitude Examination practice in verbal, reading, quantitative, and logical reasoning — built for future law students.'
  }
};
