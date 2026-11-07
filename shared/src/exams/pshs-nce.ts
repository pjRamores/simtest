import type { ExamDefinition } from './types.js';
import { ACCENT, BLUE, SKY } from './palettes.js';

/** PSHS-NCE — stub exam for the Secondary & Scholarship Admission category. */
export const PSHS_NCE_EXAM: ExamDefinition = {
  id: 'pshs-nce',
  slug: 'pshs-nce',
  dbName: 'simtest_pshs_nce',
  category: 'secondary_admission',
  name: 'PSHS-NCE Simulator',
  shortName: 'PSHS-NCE',
  fullExamName: 'Philippine Science High School National Competitive Examination',
  tagline: 'Qualify for the Philippine Science High School System.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Scientific Ability',
      label: 'Scientific Ability',
      slug: 'scientific-ability',
      icon: '👀',
      color: 'sky',
      questions: 30,
      objectives: [
        'Explain living things, cells, and human body systems',
        'Describe ecology, life cycles, and biodiversity',
        'Apply concepts of matter, its properties, and changes',
        'Understand basic atomic structure and simple reactions',
        'Analyze motion, force, energy, and simple machines',
        'Explain heat, light, sound, electricity, and magnetism',
        'Describe Earth, weather, climate, and the solar system',
        'Apply the scientific method and interpret experiments',
        'Read and interpret data from tables, graphs, and diagrams',
      ],
      scope: [
        'Biology and life science (cells, organisms, ecology)',
        'Human body systems', 
        'Chemistry (matter, properties, and changes)', 
        'Physics (force, motion, energy, simple machines)', 
        'Heat, light, and sound', 
        'Electricity and magnetism', 
        'Earth science and weather', 
        'Astronomy and the solar system', 
        'Environmental science', 
        'Scientific method and data interpretation'
      ],
    },
    {
        key: 'Quantitative Ability',
        label: 'Quantitative Ability',
        slug: 'quantitative-ability',
        icon: '■',
        color: 'blue',
        questions: 30,
        objectives: [
            'Perform accurate operations on whole numbers, fractions, and decimals',
            'Solve problems on ratio, proportion, and percentage',
            'Simplify and evaluate basic algebraic expressions',
            'Solve simple equations and inequalities',
            'Apply properties of angles, polygons, and circles',
            'Compute perimeter, area, and volume',
            'Recognize and extend number patterns and sequences',
            'Interpret data from tables, charts, and graphs',
            'Translate and solve mathematical word problems',
        ],
        scope: [
            'Arithmetic and number sense',
            'Fractions, decimals, and percentages',
            'Ratio and proportion',
            'Basic algebra',
            'Number patterns and sequences',
            'Plane geometry',
            'Measurement (perimeter, area, volume)',
            'Data interpretation and statistics',
            'Word problems',
        ],
    },
    {
        key: 'Verbal Aptitude',
        label: 'Verbal Aptitude',
        slug: 'verbal-aptitude',
        icon: '🏆',
        color: 'indigo',
        questions: 20,
        objectives: [
            'Determine word meaning and usage in context',
            'Solve verbal analogies and word relationships',
            'Identify synonyms, antonyms, and precise vocabulary',
            'Comprehend and interpret short reading passages',
            'Identify main ideas, details, and inferences',
            'Apply correct grammar, usage, and mechanics',
        ],
        scope: [
            'Vocabulary and word meaning',
            'Synonyms and antonyms',
            'Verbal analogies',
            'Word relationships',
            'Reading comprehension',
            'Main idea and inference',
            'Grammar and usage',
        ],
    },
    {
        key: 'Abstract Reasoning',
        label: 'Abstract Reasoning',
        slug: 'abstract-reasoning',
        icon: '❤',
        color: 'cyan',
        questions: 20,
        objectives: [
            'Identify patterns in figures and sequences',
            'Predict the next element in a visual series',
            'Solve figural analogies and matrix problems',
            'Group and classify figures by shared properties',
            'Reason logically with non-verbal information',
            'Apply spatial visualization and mental rotation',
        ],
        scope: [
            'Figure sequences and series',
            'Figural analogies',
            'Pattern recognition',
            'Matrix reasoning',
            'Figure grouping and classification',
            'Spatial visualization',
            'Non-verbal logic',
        ],
    }
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 60,
  },

  theme: { primary: BLUE, secondary: SKY, accent: ACCENT.amber },

  branding: {
    siteName: 'PSHS-NCE Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'PSHS-NCE Simulator <noreply@simtest.uk>',
  },

  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the PSHS National Competitive Examination',
    heroHighlight: 'PSHS-NCE',
    heroSubheadline: 'Timed practice across scientific, quantitative, verbal, and abstract reasoning to earn your Pisay slot.',
    heroStats: [
      { label: 'Subtests', value: '4' },
      { label: 'Questions', value: '100' },
      { label: 'Time Limit', value: '3h' },
    ],
    features: [
      { icon: '✖', title: 'Realistic simulation', description: 'Timed practice across the four PSHS-NCE subtests under real exam conditions.' },
      { icon: '✏', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
      { icon: '🗑', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
      { icon: '🔴', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
    ],
    faq: [
      { question: 'What does the PSHS-NCE cover?', answer: 'It assesses scientific ability, quantitative ability, verbal aptitude, and abstract reasoning.' },
      { question: 'How competitive is it?', answer: 'Slots are limited and awarded by rank, so timed practice and accuracy under pressure matter.' },
      {
        question: 'Is this affiliated with the PSHS System?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Philippine Science High School System or the DOST.'
      },
    ],
  },

  seo: {
    titleSuffix: ' | PSHS-NCE Simulator',
    landingTitle: 'PSHS-NCE Simulator — Practice for the Philippine Science HS Exam',
    defaultDescription: 'Practice for the Philippine Science High School National Competitive Examination with realistic, timed mock tests.',
    keywords: ['PSHS NCE reviewer', 'Pisay entrance exam', 'PSHS practice test'],
  },

  chrome: {
    brandGlyph: '✖',
    footerTagline: 'Realistic PSHS-NCE practice across scientific, quantitative, verbal, and abstract reasoning — built to help future Pisay scholars qualify with confidence.'
  }
};
