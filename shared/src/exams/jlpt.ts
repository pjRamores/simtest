import type { ExamDefinition } from './types.js';
import { ACCENT, PINK, ROSE } from './palettes.js';

/** JLPT N5 - stub exam for the Language Proficiency category. */
export const JLPT_EXAM: ExamDefinition = {
    id: 'jlpt',
    slug: 'jlpt',
    dbName: 'me_jlpt',
    category: 'language_proficiency',
    name: 'JLPT Simulator',
    shortName: 'JLPT',
    fullExamName: 'Japanese-Language Proficiency Test (N5)',
    tagline: 'Certify your Japanese language proficiency.',
    isFullyImplemented: false,

    subjects: [
        { key: 'Vocabulary', label: 'Vocabulary', slug: 'vocabulary', icon: '🖊', color: 'rose', questions: 25 },
        { key: 'Grammar', label: 'Grammar', slug: 'grammar', icon: '🏆', color: 'pink', questions: 25 },
        { key: 'Reading', label: 'Reading', slug: 'reading', icon: '🏆', color: 'fuchsia', questions: 25 },
        { key: 'Listening', label: 'Listening', slug: 'listening', icon: '🏆', color: 'purple', questions: 25 },
    ],
    examConfig: {
        totalQuestions: 100,
        difficultyMix: { easy: 30, medium: 45, hard: 20, very_hard: 5 },
        timeLimit: 140,
        passingPercentage: 60,
    },
    objectives: [
        'Read and recognise hiragana, katakana, and the level-appropriate kanji.',
        "Identify kanji readings (on'yomi and kun'yomi) and correct orthography.",
        'Build vocabulary of everyday words, expressions, and set phrases for the level.',
        'Choose contextually appropriate words and understand paraphrases and usage.',
        'Apply core grammar patterns and sentence-ending forms to understand sentences.',
        'Order words correctly to form grammatically accurate sentences (sentence composition).',
        'Understand grammatical function within the flow of a longer passage.',
        'Comprehend short informational texts, notices, and everyday materials.',
        'Read and interpret longer passages for main idea, detail, and inference.',
        'Locate specific information within reference/information-retrieval texts.',
        'Understand spoken Japanese in everyday conversations, tasks, and announcements.',
        'Grasp the point and expected response in short spoken exchanges.',
        'Follow extended listening for gist, sequence, and speaker intent.',
    ],
    scope: [
        'Language Knowledge — Vocabulary (Moji-Goi): kanji reading',
        'Language Knowledge — Vocabulary (Moji-Goi): orthography / kana-to-kanji',
        'Language Knowledge — Vocabulary (Moji-Goi): word formation and context-appropriate word choice',
        'Language Knowledge — Vocabulary (Moji-Goi): paraphrases and usage',
        'Language Knowledge — Grammar: selecting the correct grammatical form',
        'Language Knowledge — Grammar: sentence composition (word ordering / star sentences)',
        'Language Knowledge — Grammar: text grammar and cohesion across a passage',
        'Reading (Dokkai): short passages and everyday notices',
        'Reading (Dokkai): mid-length and long passages for main idea, detail, and inference',
        'Reading (Dokkai): information retrieval from ads, timetables, and reference texts',
        'Listening (Choukai): task-based comprehension',
        'Listening (Choukai): point comprehension and key-point listening',
        'Listening (Choukai): verbal expressions and quick response',
        'Listening (Choukai): integrated/summary comprehension of longer audio',
        'Levels N5-N1: scope and difficulty scale from basic to advanced Japanese',
    ],
    theme: { primary: ROSE, secondary: PINK, accent: ACCENT.amber },

    branding: {
        siteName: 'JLPT Simulator',
        siteUrl: 'https://www.simtest.uk',
        emailFrom: 'JLPT Simulator <noreply@simtest.uk>',
    },

    home: {
        badge: 'Coming soon',
        heroHeadline: 'Practice for the Japanese-Language Proficiency Test',
        heroHighlight: 'JLPT',
        heroSubheadline: 'Build vocabulary, grammar, reading, and listening skills for the JLPT N5 certification.',
        heroStats: [
            { label: 'Sections', value: '4' },
            { label: 'Questions', value: '100' },
            { label: 'Level', value: 'N5' },
        ],
        features: [
            { icon: '🖊', title: 'Realistic simulation', description: 'Timed JLPT N5 practice across vocabulary, grammar, reading, and listening.' },
            { icon: '🖊', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
            { icon: '🖊', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
            { icon: '🖊', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
        ],
        faq: [
            { question: 'What level is this for?', answer: 'This simulator targets the JLPT N5, the entry level of the Japanese-Language Proficiency Test.' },
            { question: 'How is the JLPT scored?', answer: 'You must reach an overall pass mark and meet minimum sectional scores; N5 covers basic Japanese.' },
            {
                question: 'Is this affiliated with the JLPT organizers?',
                answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Japan Foundation or JEES.' },
            ],
        ],
    },

    seo: {
        titleSuffix: ' | JLPT Simulator',
        landingTitle: 'JLPT Simulator — Japanese-Language Proficiency Test Reviewer',
        defaultDescription: 'Prepare for the JLPT N5 with realistic vocabulary, grammar, reading, and listening practice.',
        keywords: ['JLPT N5 reviewer', 'JLPT practice test', 'Japanese proficiency exam'],
    },

    chrome: {
        brandGlyph: '🖊',
        footerTagline: 'Realistic JLPT N5 practice across vocabulary, grammar, reading, and listening — built to help you certify your Japanese proficiency.',
        madeInText: 'for Nihongo learners',
    },
};