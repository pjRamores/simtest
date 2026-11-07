import type { ExamDefinition } from './types.js';
import { ACCENT, GREEN, LIME } from './palettes.js';

/** DOST-SEI – DOST-SEI Undergraduate Scholarship Examination (secondary admission). */
export const DOST_SEI_EXAM: ExamDefinition = {
  id: 'dost-sei',
  slug: 'dost-sei',
  dbName: 'simtest_dost_sei',
  category: 'college_admission',
  name: 'DOST-SEI Scholarship Simulator',
  shortName: 'DOST-SEI',
  fullExamName: 'DOST-SEI Undergraduate Scholarship Examination',
  tagline: 'Qualify for a DOST-SEI science and technology scholarship.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Scientific Ability',
      label: 'Scientific Ability',
      slug: 'scientific-ability',
      icon: '𝄨',
      color: 'green',
      questions: 30,
      description: 'Biology, chemistry, physics, and earth science.',
      objectives: [
        'Explain cell biology, genetics, and human body systems',
        'Describe ecology, evolution, and biodiversity',
        'Apply atomic structure, the periodic table, and bonding',
        'Balance chemical reactions and apply basic stoichiometry',
        'Solve problems on motion, forces, work, energy, and power',
        'Explain electricity, magnetism, waves, light, and sound',
        "Describe Earth's structure, weather, climate, and astronomy",
        'Apply the scientific method and interpret experiments and data',
      ],
      scope: [
        'Biology (cells, genetics, human systems, ecology, evolution)',
        'Chemistry (matter, atomic structure, bonding, reactions)',
        'Physics (mechanics, energy, electricity, waves)',
        'Earth science and geology',
        'Weather, climate, and oceanography',
        'Astronomy and the solar system',
        'Environmental science',
        'Scientific method and data interpretation',
      ],
    },
    {
      key: 'Mathematical Ability',
      label: 'Mathematical Ability',
      slug: 'mathematical-ability',
      icon: '𝄧',
      color: 'lime',
      questions: 30,
      description: 'Arithmetic, algebra, geometry, and trigonometry.',
      objectives: [
        'Perform accurate operations on integers, fractions, and decimals',
        'Solve problems on ratio, proportion, and percentage',
        'Simplify and evaluate algebraic expressions',
        'Solve linear and quadratic equations, inequalities, and systems',
        'Analyze functions, sequences, and their graphs',
        'Apply properties of angles, triangles, polygons, and circles',
        'Compute perimeter, area, surface area, and volume',
        'Apply trigonometric ratios and identities',
        'Interpret data and apply basic statistics and probability',
        'Model and solve mathematical word problems',
      ],
      scope: [
        'Arithmetic and number sense',
        'Ratio, proportion, and percentage',
        'Algebra: expressions, equations, and inequalities',
        'Functions and sequences',
        'Plane and solid geometry',
        'Coordinate geometry',
        'Trigonometry',
        'Statistics and probability',
        'Word problems',
      ],
    },
    {
      key: 'Abstract Reasoning',
      label: 'Abstract Reasoning',
      slug: 'abstract-reasoning',
      icon: '𝄧',
      color: 'emerald',
      questions: 20,
      description: 'Pattern recognition and logical reasoning.',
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
      key: 'Reading Comprehension',
      label: 'Reading Comprehension',
      slug: 'reading-comprehension',
      icon: '𝄧',
      color: 'teal',
      questions: 20,
      description: 'Passage analysis and inference.',
      objectives: [
        "Identify the main idea and author's purpose",
        'Locate and interpret supporting details',
        'Draw inferences and logical conclusions',
        'Interpret vocabulary and phrases in context',
        "Analyze the author's tone and point of view",
        'Recognize passage structure and organization',
      ],
      scope: ['Main idea and purpose', 'Supporting details', 'Inference and conclusion', 'Vocabulary in context', "Author's tone and point of view", 'Passage structure'],
    },
  ],

  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 60,
  },
  theme: { primary: GREEN, secondary: LIME, accent: ACCENT.amber },
  branding: {
    siteName: 'DOST-SEI Scholarship Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'DOST-SEI Simulator <noreply@simtest.uk>',
  },
  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the DOST-SEI Scholarship Exam',
    heroHighlight: 'DOST-SEI',
    heroSubheadline: 'Timed science, math, and reasoning practice to help you qualify for a DOST-SEI undergraduate S&T scholarship.',
    heroStats: [
      { label: 'Sections', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Time Limit', value: '3h' },
    ],
    features: [
      { icon: '❶', title: 'Science-focused simulation', description: 'Practice the aptitude and science items the scholarship exam emphasizes.' },
      { icon: '❷', title: 'Instant scoring', description: 'Get your score and per-section breakdown immediately.' },
      { icon: '❸', title: 'Smart analytics', description: 'Track your progress and target your weakest science and math topics.' },
      { icon: '❹', title: 'Focused review', description: 'Read the explanation behind every answer.' },
    ],
    faq: [
      {
        question: 'Who can take the DOST-SEI scholarship exam?',
        answer: 'Graduating high school students pursuing priority science and technology courses are typically eligible; check DOST-SEI for the official qualifications.',
      },
      {
        question: 'What does the exam cover?', answer: 'It emphasizes scientific ability, mathematical ability, abstract reasoning, and reading comprehension.' },
      {
        question: 'How do I prepare effectively?', answer: 'Take full-length timed simulations, then drill your weakest science and math subtopics with focused practice.' },
      {
        question: 'Is this affiliated with DOST-SEI?',
        answer:
          'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Department of Science and Technology or its Science Education Institute.',
      }
    ],
  },
  seo: {
    titleSuffix: ' | DOST-SEI Scholarship Simulator',
    landingTitle: 'DOST-SEI Simulator — Practice for the DOST Scholarship Exam',
    defaultDescription: 'Practice for the DOST-SEI Undergraduate Scholarship Examination with realistic, timed mock tests in science, math, and reasoning.',
    keywords: ['DOST SEI reviewer', 'DOST scholarship exam', 'DOST SEI practice test', 'science scholarship reviewer'],
  },
  chrome: {
    brandGlyph: '🚇',
    footerTagline: 'Realistic DOST-SEI scholarship practice in science, math, and reasoning — built to help future scholars qualify with confidence.'
  }
};
