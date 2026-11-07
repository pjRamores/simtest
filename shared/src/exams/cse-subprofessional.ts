import type {ExamDefinition} from './types.js';
import {ACCENT, AMBER, ORANGE} from './palettes.js';

/** CSE-PPT Subprofessional — Civil Service Exam, Subprofessional level (civil service). */
export const CSE_SUBPROF_EXAM: ExamDefinition = {
    id: 'cse-subprofessional',
    slug: 'cse-subprofessional',
    dbName: 'simtest_cse_subprofessional',
    category: 'civil_service',
    name: 'CSE Subprofessional Simulator',
    shortName: 'CSE Subprof',
    fullExamName: 'Civil Service Examination — Career Service Subprofessional',
    tagline: 'Earn your subprofessional civil service eligibility.',
    isFullyImplemented: false,
    subjects: [
        {
            key: 'Numerical Ability',
            label: 'Numerical Ability',
            slug: 'numerical-ability',
            icon: '🏆',
            color: 'amber',
            questions: 30,
            description: 'Basic operations, word problems, and number sequences.',
            objectives: [
                'Perform accurate operations on whole numbers, fractions, and decimals',
                'Solve everyday numerical word problems',
                'Apply ratio, proportion, and percentage',
                'Complete number sequences and identify patterns',
                'Interpret simple data from tables and charts',
                'Solve basic measurement problems'
            ],
            scope: [
                'Basic operations',
                'Fractions, decimals, and percentages',
                'Ratio and proportion',
                'Number sequences and patterns',
                'Measurement',
                'Data interpretation',
                'Word problems'
            ],
        },
        {
            key: 'Verbal Ability',
            label: 'Verbal Ability',
            slug: 'verbal-ability',
            icon: '🇬🇧',
            color: 'orange',
            questions: 30,
            description: 'Grammar, vocabulary, spelling, and paragraph organization.',
            objectives: [
                'Apply correct grammar and word usage',
                'Spell words correctly and choose precise vocabulary',
                'Determine word meaning, synonyms, and antonyms',
                'Solve simple analogies and word relationships',
                'Organize sentences into coherent paragraphs',
                'Comprehend short reading passages',
            ],
            scope: ['Grammar and usage', 'Vocabulary', 'Spelling', 'Synonyms and antonyms', 'Analogies', 'Paragraph organization', 'Reading comprehension'],
        },
        {
            key: 'Clerical Ability',
            label: 'Clerical Ability',
            slug: 'clerical-ability',
            icon: '📹',
            color: 'yellow',
            questions: 20,
            description: 'Filing, alphabetizing, and attention to detail.',
            objectives: [
                'Arrange items alphabetically and numerically',
                'Apply correct filing, coding, and indexing rules',
                'Detect differences and errors in names and records',
                'Match and verify data accurately',
                'Maintain speed and attention to detail',
            ],
            scope: ['Alphabetizing', 'Filing, coding, and indexing', 'Error detection', 'Name and record matching', 'Attention to detail', 'Speed and accuracy'],
        },
        {
            key: 'General Information',
            label: 'General Information',
            slug: 'general-information',
            icon: '⚙️',
            color: 'amber',
            questions: 20,
            description: 'Philippine Constitution, Code of Conduct, and current events.',
            objectives: [
                'Recall key provisions of the 1987 Philippine Constitution',
                'Apply the Code of Conduct for public officials (RA 6713)',
                'Identify basic rights, duties, and civic responsibilities',
                'Explain principles of peace and human rights',
                'Recall facts in Philippine history and government',
                'Stay aware of Philippine current events',
            ],
            scope: [
                '1987 Philippine Constitution',
                'Code of Conduct and Ethical Standards (RA 6713)',
                'Peace and human rights',
                'Rights and civic responsibilities',
                'Philippine history and government',
                'Current events and general knowledge',
            ],
        },
    ],
    examConfig: {
        totalQuestions: 100,
        difficultyMix: {easy: 30, medium: 40, hard: 20, very_hard: 10},
        timeLimit: 150,
        passingPercentage: 80,
    },
    theme: {primary: AMBER, secondary: ORANGE, accent: ACCENT.gold},
    branding: {
        siteName: 'CSE Subprofessional Simulator',
        siteUrl: 'https://www.simtest.uk',
        emailFrom: 'CSE Subprof Simulator <noreply@simtest.uk>'
    },
    home: {
        badge: 'Coming soon',
        heroHeadline: 'Prepare for the Civil Service Exam — Subprofessional',
        heroHighlight: 'CSE Subprofessional',
        heroSubheadline: 'Timed numerical, verbal, clerical, and general information practice to help you earn your subprofessional eligibility.',
        heroStats: [
            {label: 'Sections', value: '4'},
            {label: 'Questions', value: '100'},
            {label: 'Passing', value: '80%'},
        ],
        features: [
            {icon: '🚬', title: 'Realistic timing', description: 'Practice each section under exam-style time limits.'},
            {icon: '🎨', title: 'Instant scoring', description: 'Get your score and per-section breakdown immediately.'},
            {icon: '📽', title: 'Progress tracking', description: 'See trends and focus on the areas holding you back.'},
            {icon: '💡', title: 'Clear explanations', description: 'Review the reasoning behind every answer.'},
        ],
        faq: [
            {
                question: 'What is the difference between Professional and Subprofessional?',
                answer:
                    'The Subprofessional level covers numerical, verbal, clerical, and general information for first-level positions, while the Professional level targets second-level'
                    + ' positions with more complex items.',
            },
            {
                question: 'What score do I need to pass?',
                answer: 'A general rating of 80% is typically required; confirm the current standard with the Civil Service Commission.'
            },
            {
                question: 'How do I prepare?',
                answer: 'Take full-length timed simulations and drill the sections where you score lowest, especially clerical speed and accuracy.'
            },
            {
                question: 'Is this affiliated with the CSC?',
                answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Civil Service Commission.'
            },
        ]
    },
    seo: {
        titleSuffix: ' | CSE Subprofessional Simulator',
        landingTitle: 'CSE Subprofessional Simulator — Civil Service Exam Practice',
        defaultDescription: 'Practice for the Civil Service Examination Subprofessional level with realistic, timed mock tests and instant scoring.',
        keywords: ['civil service exam subprofessional', 'CSE reviewer', 'CSC subprofessional practice test', 'civil service reviewer'],
    },
    chrome: {
        brandGlyph: '💪',
        footerTagline: 'Realistic Civil Service Subprofessional practice across numerical, verbal, clerical, and general information — built to help you earn your eligibility.'
    }
};
