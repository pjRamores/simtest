import type { ExamDefinition } from './types.js';
import { ACCENT, NAVY, SKY } from './palettes.js';

/** ACET — Ateneo College Entrance Test (college admission). */
export const ACET_EXAM: ExamDefinition = {
  id: 'acet',
  slug: 'acet',
  dbName: 'me_acet',
  category: 'college_admission',
  name: 'ACET Simulator',
  shortName: 'ACET',
  fullExamName: 'Ateneo College Entrance Test',
  tagline: 'Realistic practice for the Ateneo College Entrance Test.',
  isFullyImplemented: false,

  subjects: [
    {
      key: 'English',
      label: 'English',
      slug: 'english',
      icon: '🗣',
      color: 'navy',
      questions: 25,
      description: 'Grammar, usage, vocabulary, and sentence correction.',
      objectives: [
        'Identify and correct errors in grammar, usage, and mechanics',
        'Apply subject-verb and pronoun-antecedent agreement',
        'Maintain consistent and correct verb tense, voice, and mood',
        'Recognize and fix run-ons, fragments, and misplaced or dangling modifiers',
        'Apply correct punctuation, capitalization, and spelling',
        'Choose precise, idiomatic vocabulary in context',
        'Interpret word analogies and relationships',
        'Select clear, concise, and effective sentence expression',
        'Recognize appropriate diction, tone, and register',
      ],
      scope: [
        'Grammar and usage',
        'Subject-verb and pronoun agreement',
        'Verb tense, voice, and mood',
        'Sentence structure (run-ons, fragments, modifiers)',
        'Punctuation, capitalization, and mechanics',
        'Spelling',
        'Vocabulary in context',
        'Word analogies and relationships',
        'Idiomatic expression',
        'Diction, tone, and register',
        'Sentence correction and improvement',
      ],
    ]
  ]
}
{
  key: 'Mathematics',
  label: 'Mathematics',
  slug: 'mathematics',
  icon: '🎙',
  color: 'sky',
  questions: 25,
  description: 'Algebra, geometry, and problem solving.',
  objectives: [
    'Perform accurate operations on integers, fractions, decimals, and percentages',
    'Solve problems on ratio, proportion, and rate',
    'Simplify and evaluate algebraic expressions',
    'Solve linear and quadratic equations, inequalities, and systems',
    'Analyze functions, sequences, and their graphs',
    'Apply properties of angles, triangles, polygons, and circles',
    'Compute perimeter, area, surface area, and volume',
    'Use coordinate geometry (distance, midpoint, and slope)',
    'Interpret data and apply basic statistics and probability',
    'Translate and solve real-world word problems',
  ],
  scope: [
    'Arithmetic and number sense',
    'Fractions, decimals, and percentages',
    'Ratio, proportion, and rate',
    'Algebra: expressions, equations, and inequalities',
    'Functions, sequences, and series',
    'Plane geometry (angles, triangles, polygons, circles)',
    'Solid geometry (surface area and volume)',
    'Coordinate geometry',
    'Statistics and probability',
    'Word problems',
  ],
},
{
  key: 'Reading Comprehension',
  label: 'Reading Comprehension',
  slug: 'reading-comprehension',
  icon: '🏆',
  color: 'blue',
  questions: 25,
  description: 'Long-form passages with inference and main-idea items.',
  objectives:
    "Identify the main idea, thesis, and author's purpose",
    'Locate and interpret supporting details',
    'Draw inferences and logical conclusions from the text',
    "Analyze author's tone, attitude, and point of view",
    'Determine word meaning from context',
    'Recognize passage structure and organization',
    'Distinguish fact from opinion and evaluate arguments',
  ],
  scope: [
    'Main idea and purpose',
    'Supporting details',
    'Inference and conclusion',
    "Author's tone and attitude",
    'Point of view and bias',
    'Vocabulary in context',
    'Passage structure and organization',
    'Fact versus opinion',
    'Argument evaluation',
  ],
},
{
  key: 'Quantitative Reasoning',
  label: 'Quantitative Reasoning',
  slug: 'quantitative-reasoning',
  icon: '🌐',
  color: 'indigo',
  questions: 25,
  description: 'Logic, patterns, and data interpretation.',
  objectives:
    'Recognize and extend numerical and figural patterns',
    'Reason with sequences, series, and progressions',
    'Solve number and figure analogies',
    'Interpret data from tables, charts, and graphs',
    'Apply logical reasoning to abstract problems',
    'Analyze relationships to draw valid conclusions',
    'Apply quantitative logic to problem solving',
  ],
  scope: [
    'Number and figure patterns',
    'Sequences and series',
    'Analogies (numerical and figural)',
    'Data interpretation (tables, charts, graphs)',
    'Logical reasoning',
    'Abstract and non-verbal reasoning',
    'Quantitative problem solving',
  ],
}
{
  "description": "Raw, literal pixel-for-pixel character copy. Do not refactor, fix, or format code.",
  "instructions": "No Markdown, extra characters, or space except for distinct characters (e.g., `export` vs `extort`). No UI line numbers or gutter icons."
}
examConfig: {
  totalQuestions: 100,
  difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
  timeLimit: 180,
  passingPercentage: 60,
},
theme: { primary: NAVY, secondary: SKY, accent: ACCENT.gold },

branding: {
  siteName: 'ACET Simulator',
  siteUrl: 'https://www.simtest.uk',
  emailFrom: 'ACET Simulator <noreply@simtest.uk>',
},

home: {
  badge: 'Coming soon',
  heroHeadline: 'Prepare for the Ateneo College Entrance Test',
  heroHighlight: 'ACET',
  heroSubheadline: 'Timed English, Math, Reading, and Quantitative Reasoning practice built to help you earn a slot at the Ateneo.',
  heroStats: [
    { label: 'Sections', value: '4' },
    { label: 'Questions', value: '100' },
    { label: 'Time Limit', value: '3h' },
  ],
  features: [
    { icon: '♠', title: 'True-to-format sections', description: 'Practice each ACET section under realistic time pressure.' },
    { icon: '♣', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
    { icon: '☁', title: 'Progress analytics', description: 'Track improvement over time and surface weak areas.' },
    { icon: '☒', title: 'Full explanations', description: 'Review the correct answer and rationale for every item.' },
  ],
  faq: [
    {
      question: 'What does the ACET cover?',
      answer: 'The ACET assesses English, Mathematics, Reading Comprehension, and quantitative/analytical reasoning, alongside an essay in the actual test.',
    },
    {
      question: 'How should I prepare for the ACET?',
      answer: 'Combine timed, full-length simulations with focused drills on your weakest sections, and review the explanation for every question you miss.',
    },
    {
      question: 'Is this affiliated with the Ateneo de Manila University?',
      answer: 'No. ACET Simulator is an independent study tool and is not affiliated with, endorsed by, or connected to the Ateneo de Manila University.',
    },
    {
      question: 'How is my score calculated?',
      answer: 'Each mock reports raw correct/incorrect counts per section and an overall percentage, with analytics tracking your accuracy trends.',
    },
    ],
  ],
},

seo: {
  titleSuffix: ' | ACET Simulator',
  landingTitle: 'ACET Simulator — Practice for the Ateneo College Entrance Test',
  defaultDescription: 'Practice for the Ateneo College Entrance Test with realistic, timed mock exams covering English, Math, Reading, and reasoning.',
  keywords: ['ACET reviewer', 'Ateneo entrance exam', 'ACET practice test', 'ACET online review'],
},

chrome: {
  brandGlyph: '♠',
  footerTagline: 'Realistic ACET practice across English, Math, Reading, and reasoning — built to help future Ateneans walk into test day prepared.',
}
} ;