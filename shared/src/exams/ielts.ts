import type { ExamDefinition } from './types.js';
import { ACCENT, CRIMSON, RED } from './palettes.js';

/** IELTS Academic – International English Language Testing System (language proficiency). */
export const IELTS_EXAM: ExamDefinition = {
  id: 'ielts',
  slug: 'ielts',
  dbName: 'simtest_ielts',
  category: 'language_proficiency',
  name: 'IELTS Academic Simulator',
  shortName: 'IELTS',
  fullExamName: 'International English Language Testing System (Academic)',
  tagline: 'Boost your band score for study and migration abroad.',
  isFullyImplemented: false,
  subjects: [
    { key: 'Listening', label: 'Listening', slug: 'listening', icon: '🔍', color: 'crimson', questions: 40, description: 'Four recorded sections with a range of question types.' },
    { key: 'Reading', label: 'Reading', slug: 'reading', icon: '🔍', color: 'red', questions: 40, description: 'Three long academic passages with varied tasks.' },
    { key: 'Writing', label: 'Writing', slug: 'writing', icon: '🔍', color: 'rose', questions: 10, description: 'Task 1 data description and Task 2 argumentative essay.' },
    { key: 'Speaking', label: 'Speaking', slug: 'speaking', icon: '🔍', color: 'pink', questions: 10, description: 'Interview, cue-card talk, and two-way discussion.' },
  ],

  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 165,
    passingPercentage: 65,
  },

  objectives: [
    'Understand main ideas, specific detail, and speaker attitude across four listening sections.',
    'Follow everyday conversations, monologues, and academic discussions in the Listening test.',
    'Answer varied listening question types: multiple choice, matching, plans/maps, form/note/table/flow-chart completion, sentence completion, and short answer.',
    'Skim and scan three academic reading passages for gist, detail, and organisation.',
    "Identify the writer's opinion, attitude, and purpose in academic texts.",
    'Answer varied reading question types: multiple choice, True/False/Not Given, Yes/No/Not Given, matching headings/information/features, sentence and summary completion, and diagram labelling.',
    'Describe and summarise visual data (graph, table, chart, diagram, or process) in Writing Task 1.',
    'Write a clear, well-organised argumentative essay responding to a prompt in Writing Task 2."',
    'Present, develop, and support ideas with appropriate structure, cohesion, and paragraphing.',
    'Answer familiar personal questions fluently in Speaking Part 1.',
    'Deliver an extended monologue from a cue card in Speaking Part 2.',
    'Discuss abstract ideas and justify opinions in the Speaking Part 3 two-way discussion.',
    'Demonstrate range and accuracy in vocabulary (lexical resource) across all skills.',
    'Use a range of grammatical structures accurately and flexibly across all skills.',
    'Manage time effectively and transfer answers accurately within test constraints.',
  ],
  scope: [
    'Listening: Section 1 – everyday social conversation between two speakers',
    'Listening: Section 2 – monologue in an everyday social context',
    'Listening: Section 3 – conversation in an academic/training context',
    'Listening: Section 4 – academic monologue or lecture',
    'Listening: question types – multiple choice, matching, plan/map/diagram labelling, form/note/table/flow-chart/summary completion, sentence completion, short-answer',
    'Reading: three long academic passages of increasing difficulty',
    'Reading: skimming, scanning, and reading for detail and gist',
    'Reading: identifying main ideas, opinion, attitude, and purpose',
    'Reading: question types – multiple choice, True/False/Not Given, Yes/No/NotGiven, matching headings/information/features/sentence endings,',
    'sentence/summary/note/table/flow-chart completion, diagram labelling, short-answer',
    'Writing Task 1: describing and summarising visual data (line graph, bar chart, pie chart, table, map, process diagram) in at least 150 words',
    'Writing Task 2: argumentative/discursive essay of at least 250 words',
    'Writing: task achievement/response, coherence and cohesion, lexical resource, grammatical range and accuracy',
    'Speaking Part 1: introduction and interview on familiar topics',
    'Speaking Part 2: individual long turn from a cue card (1-2 minutes)',
    'Speaking Part 3: two-way discussion of abstract ideas linked to Part 2',
    'Speaking: fluency and coherence, lexical resource, grammatical range and accuracy, pronunciation',
  ],

  theme: { primary: CRIMSON, secondary: RED, accent: ACCENT.amber },

  branding: {
    siteName: 'IELTS Academic Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'IELTS Simulator <noreply@simtest.uk>',
  },

  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the IELTS Academic test',
    heroHighlight: 'IELTS',
    heroSubheadline: 'Timed Listening, Reading, Writing, and Speaking practice to help you reach the band score your university or visa requires.',
    heroStats: [
      { label: 'Skills', value: '4' },
      { label: 'Band Scale', value: '1-9' },
      { label: 'Duration', value: '~2h45m' },
    ],
    features: [
      { icon: '🔍', title: 'Full-length sections', description: 'Practice each of the four skills under authentic timing.' },
      { icon: '🔍', title: 'Instant scoring', description: 'Get objective Listening and Reading scores immediately.' },
      { icon: '🔍', title: 'Band analytics', description: 'Track your estimated band across all four skills.' },
      { icon: '@', title: 'Model answers', description: 'Study explanations and sample responses for every task.' },
    ],
    faq: [
      {
        question: 'What is the difference between IELTS Academic and General Training?',
        answer: 'Academic is for higher education and professional registration; General Training is for work and migration. This simulator targets the Academic module.',
      },
      {
        question: 'How is IELTS scored?', answer: 'Each of the four skills is scored on a band from 1 to 9, and the overall band is the average of the four.' },
      {
        question: 'How should I prepare?',
        answer: 'Practice full-length timed sections regularly, and review model answers and explanations to raise your Writing and Speaking bands.',
      },
      {
        question: 'Is this affiliated with the official IELTS partners?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the British Council, IDP, or Cambridge Assessment English.',
      },
    ],
  },

  seo: {
    titleSuffix: ' | IELTS Academic Simulator',
    landingTitle: 'IELTS Simulator – Practice for the IELTS Academic Test',
    defaultDescription: 'Practice for the IELTS Academic test with realistic, timed Listening, Reading, Writing, and Speaking mock exams."',
    keywords: ['IELTS reviewer', 'IELTS practice test', 'IELTS Academic reviewer', 'IELTS band score practice'],
  },

  chrome: {
    brandGlyph: '🔍',
    footerTagline: 'Realistic IELTS Academic practice across Listening, Reading, Writing, and Speaking – built to help you reach your target band.',
    madeInText: 'for English learners worldwide',
  },
};
