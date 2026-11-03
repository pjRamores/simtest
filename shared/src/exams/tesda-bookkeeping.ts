import type { ExamDefinition } from './types.js';
import { ACCENT, CYAN, TEAL } from './palettes.js';

/** TESDA Bookkeeping NC III — stub for the TESDA Skills Certification category. */
export const TESDA_BOOKKEEPING_EXAM: ExamDefinition = {
    id: 'tesda-bookkeeping',
    slug: 'tesda-bookkeeping',
    dbName: 'simtest_tesda_bookkeeping',
    category: 'skills_certification',
    name: 'Bookkeeping NC III Simulator',
    shortName: 'Bookkeeping NC III',
    fullExamName: 'TESDA Bookkeeping NC III Assessment',
    tagline: 'Pass your TESDA competency assessment.',
    isFullyImplemented: false,
    subjects: [
  { key: 'Journalizing Transactions', label: 'Journalizing Transactions', slug: 'journalizing-transactions', icon: '🔗', color: 'teal', questions: 15 },
  { key: 'Posting Transactions', label: 'Posting Transactions', slug: ' posting-transactions', icon: '🔗', color: 'cyan', questions: 15 },
  { key: 'Trial Balance', label: 'Trial Balance', slug: 'trial-balance', icon: '🔗', color: 'emerald', questions: 15 },
  { key: 'Financial Statements', label: 'Financial Statements', slug: 'financial-statements', icon: '🔗', color: 'sky', questions: 15 },
],

examConfig: {
  totalQuestions: 60,
  difficultyMix: { easy: 30, medium: 45, hard: 20, very_hard: 5 },
  timeLimit: 120,
  passingPercentage: 75,
},

objectives: [
  'Prepare chart of accounts consistent with the nature of the business.',
  'Identify and classify accounts under assets, liabilities, equity, income, and expenses.',
  'Analyse business documents and transactions using the double-entry system.',
  'Journalize transactions accurately in the general and special journals.',
  'Apply the rules of debit and credit to record transactions.',
  'Post journal entries to the general ledger and subsidiary ledgers.',
  'Prepare a trial balance and check the equality of debits and credits.',
  'Identify and correct errors revealed by the trial balance.',
  'Prepare adjusting entries for accruals, deferrals, depreciation, and bad debts.',
  'Complete the worksheet and adjusted trial balance.',
  'Prepare financial statements: income statement, balance sheet, statement of changes in equity, and cash flow statement.',
  'Prepare closing entries and a post-closing trial balance.',
  'Apply generally accepted accounting principles (GAAP) and relevant bookkeeping standards.',
  'Observe occupational health and safety and workplace practices.',
],

scope: [
  'Journalize Transactions: prepare chart of accounts',
  'Journalize Transactions: analyse documents and identify accounts affected',
  'Journalize Transactions: apply rules of debit and credit (double-entry system)',
  'Journalize Transactions: record in general and special journals',
  'Post Transactions: transfer journal entries to the general ledger',
  'Post Transactions: maintain subsidiary ledgers',
  'Post Transactions: foot and balance ledger accounts',
  'Prepare Trial Balance: list ledger balances and total debits and credits',
  'Prepare Trial Balance: identify and correct errors',
  'Prepare Trial Balance: prepare adjusting entries and adjusted trial balance',
  'Prepare Financial Reports: prepare the income statement',
  'Prepare Financial Reports: prepare the balance sheet / statement of financial position',
  'Prepare Financial Reports: prepare the statement of changes in equity',
  'Prepare Financial Reports: prepare the statement of cash flows',
  'Prepare Financial Reports: prepare closing entries and post-closing trial balance',
  'Review and interpret financial statements against accounting standards',
  'Observe workplace occupational health and safety practices',
],

theme: { primary: TEAL, secondary: CYAN, accent: ACCENT.amber },

branding: {
  siteName: 'Bookkeeping NC III Simulator',
  siteUrl: 'https://www.simtest.uk',
  emailFrom: 'Bookkeeping NC III Simulator <noreply@simtest.uk>',
},

home: {
  badge: 'Coming soon',
  heroHeadline: 'Practice for the TESDA Bookkeeping NC III Assessment',
  heroHighlight: 'NC III',
  heroSubheadline: 'Drill journalizing, posting, trial balance, and financial statements for your competency assessment.',
  heroStats: [
    { label: 'Competencies', value: '4' },
    { label: 'Questions', value: '60' },
    { label: 'Passing', value: '75%' },
  ],
  features: [
    { icon: '♂', title: 'Realistic simulation', description: 'Competency-based practice across the core bookkeeping units.' },
    { icon: '♀', title: 'Instant scoring', description: 'See your score and per-competency breakdown the moment you submit.' },
    { icon: '✓', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
    { icon: '☒', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
  ],
  faq: [
    { question: 'What is Bookkeeping NC III?', answer: 'A TESDA national certificate covering journalizing, posting, trial balances, and financial reports.' },
    { question: 'What does the assessment involve?', answer: 'A written knowledge test plus a hands-on demonstration; this simulator focuses on the written component.' },
    {
      question: 'Is this affiliated with TESDA?',
      answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Technical Education and Skills Development Authority.'
    },
  ],
},

seo: {
  titleSuffix: ' | Bookkeeping NC III Simulator',
  landingTitle: 'Bookkeeping NC III Simulator – TESDA Assessment Reviewer',
  defaultDescription: 'Prepare for the TESDA Bookkeeping NC III assessment with realistic competency-based practice tests.',
  keywords: ['Bookkeeping NC III reviewer', 'TESDA bookkeeping assessment', 'NC III practice test'],
},

chrome: {
  brandGlyph: '🔗',
  footerTagline: 'Competency-based Bookkeeping NC III practice — journalizing, posting, trial balances, and financial reports — built to help you pass your TESDA assessment.',
},
};
