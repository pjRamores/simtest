import type { ExamDefinition } from './types.js';
import { ACCENT, FUCHSIA, VIOLET } from './palettes.js';

/** NMAT – stub exam for the Graduate & Postgraduate Admission category. */
export const NMAT_EXAM: ExamDefinition = {
    id: 'nmat',
    slug: 'nmat',
    dbName: 'simtest_nmat',
    category: 'graduate_admission',
    name: 'NMAT Simulator',
    shortName: 'NMAT',
    fullExamName: 'National Medical Admission Test',
    tagline: 'Sharpen your reasoning for medical school admission.',
    isFullyImplemented: false,
    subjects:
    [
        {
            key: 'Verbal Reasoning',
            label: 'Verbal Reasoning',
            slug: 'verbal-reasoning',
            icon: '□',
            color: 'violet',
            questions: 25,
            objectives:
                [
                    'Solve word analogies and identify relationships',
                    'Determine word meaning through context',
                    'Identify synonyms, antonyms, and precise vocabulary',
                    'Comprehend and interpret written passages',
                    'Identify main ideas, details, and inferences',
                    'Reason logically with verbal information',
                ],
            scope: ['Word analogies', 'Vocabulary in context', 'Synonyms and antonyms', 'Reading comprehension', 'Main idea and inference', 'Verbal relationships', 'Sentence logic'],
        },
        {
            key: 'Inductive Reasoning',
            label: 'Inductive Reasoning',
            slug: 'inductive-reasoning',
            icon: '⊙',
            color: 'fuchsia',
            questions: 25,
            objectives:
                [
                    'Identify patterns and rules from given examples',
                    'Classify and group figures by shared properties',
                    'Predict the next term in a figure or number series',
                    'Detect the odd or unrelated item in a set',
                    'Draw generalizations from specific observations',
                    'Reason from specific cases to general rules',
                ],
            scope: [
                'Figure series',
                'Number series',
                'Figure grouping and classification',
                'Pattern recognition',
                'Odd-one-out identification',
                'Rule induction',
                'Analogical reasoning',
            ],
        },
        {
            key: 'Quantitative Reasoning',
            label: 'Quantitative Reasoning',
            slug: 'quantitative-reasoning',
            icon: '⊙',
            color: 'purple',
            questions: 25,
            objectives:
                [
                    'Perform accurate arithmetic and number operations',
                    'Solve algebraic equations, expressions, and inequalities',
                    'Apply geometric and coordinate relationships',
                    'Solve problems on ratio, proportion, and percentage',
                    'Interpret data from tables, charts, and graphs',
                    'Apply basic statistics and probability',
                    'Solve quantitative word problems accurately and quickly',
                ],
            scope: [
                'Arithmetic and number sense',
                'Algebra',
                'Geometry',
                'Coordinate geometry',
                'Ratio, proportion, and percentage',
                'Data interpretation',
                'Statistics and probability',
                'Quantitative problem solving',
            ],
        },
        {
            key: 'Perceptual Acuity',
            label: 'Perceptual Acuity',
            slug: 'perceptual-acuity',
            icon: '⊙',
            color: 'pink',
            questions: 25,
            objectives:
                [
                    'Compare figures and detect subtle differences',
                    'Identify mirror and inverted images',
                    'Locate hidden or embedded figures',
                    'Mentally rotate and manipulate shapes',
                    'Match identical patterns and details quickly',
                    'Process fine visual detail accurately under time pressure',
                ],
            scope: ['Figure comparison', 'Mirror and inverted images', 'Hidden and embedded figures', 'Spatial rotation', 'Visual matching', 'Attention to detail'],
        },
    ],

    examConfig:
    {
        totalQuestions: 100,
        difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
        timeLimit: 180,
        passingPercentage: 60,
    },

    theme: { primary: VIOLET, secondary: FUCHSIA, accent: ACCENT.cyan },

    branding:
    {
        siteName: 'NMAT Simulator',
        siteUrl: 'https://www.simtest.uk',
        emailFrom: 'NMAT Simulator <noreply@simtest.uk>',
        home: {
            badge: 'Coming soon',
            heroHeadline: 'Practice for the National Medical Admission Test',
            heroHighlight: 'NMAT',
            heroSubheadline: 'Build speed and accuracy across verbal, inductive, quantitative, and perceptual reasoning subtests.',
            heroStats: [
                { label: 'Subtests', value: '4' },
                { label: 'Questions', value: '100' },
                { label: 'Time Limit', value: '3h' },
            ],
            features: [
                { icon: '🤊', title: 'Realistic simulation', description: "Timed practice across NMAT's verbal, inductive, quantitative, and perceptual subtests." },
                { icon: '🚬', title: 'Instant scoring', description: 'See your score and per-section breakdown the moment you submit.' },
                { icon: '📞', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.' },
                { icon: '🖤', title: 'Focused review', description: 'Read the correct answer and explanation for every item.' },
            ],
            faq: [
                {
                    question: 'What does the NMAT measure?',
                    answer: 'Part I tests mental ability across verbal, inductive, quantitative, and perceptual reasoning; Part II covers science subjects.',
                },
                {
                    question: 'How is the NMAT scored?', answer: 'Scores are reported as percentile ranks, and many medical schools set a minimum percentile for admission.' },
                {
                    question: 'Is this affiliated with the CEM?',
                    answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Center for Educational Measurement.',
                },
            ],
        },
        seo: {
            titleSuffix: ' | NMAT Simulator',
            landingTitle: 'NMAT Simulator — Practice for the National Medical Admission Test',
            defaultDescription: 'Prepare for the NMAT with realistic aptitude practice across all four reasoning subtests.',
            keywords: ['NMAT reviewer', 'NMAT practice test', 'medical school entrance exam'],
        },
        chrome: {
            brandGlyph: '%',
            footerTagline: 'Timed NMAT practice for verbal, inductive, and quantitative reasoning plus perceptual acuity — sharpen the thinking medical school demands.',
        },
    }
};
