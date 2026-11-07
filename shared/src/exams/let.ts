import type {ExamDefinition} from './types.js';
import {ACCENT, EMERALD, TEAL} from './palettes.js';

/** LET — stub exam for the Licensure Examination category. */
export const LET_EXAM: ExamDefinition = {
    id: 'let',
    slug: 'let',
    dbName: 'simtest_let',
    category: 'licensure',
    name: 'LET Simulator',
    shortName: 'LET',
    fullExamName: 'Licensure Examination for Teachers',
    tagline: 'Pass the board and earn your teaching license.',
    isFullyImplemented: false,
    subjects: [
        {
            key: 'General Education',
            label: 'General Education',
            slug: 'general-education',
            icon: '@',
            color: 'emerald',
            questions: 40,
            objectives: [
                'Demonstrate mastery of English grammar, usage, and comprehension',
                'Apply Filipino grammar, wika, at pagbasa',
                'Solve arithmetic, algebra, and geometry problems',
                'Interpret data and apply basic statistics',
                'Explain fundamental concepts in the natural sciences',
                'Recall key events, figures, and themes in Philippine history',
                'Analyze concepts in geography, economics, and government',
                'Evaluate social, environmental, and current issues',
                'Apply logic and critical-thinking skills',
            ],
            scope: [
                'English language and reading comprehension',
                'Filipino: wika, balarila, at pagbasa',
                'Mathematics (arithmetic, algebra, geometry)',
                'Statistics and data interpretation',
                'Biological and physical sciences',
                'Philippine history',
                'Geography, Economics, and Government',
                'Social sciences and current events',
                'Environmental and population education',
                'Critical thinking and logic',
            ],
        },
        {
            key: 'Professional Education',
            label: 'Professional Education',
            slug: 'professional-education',
            icon: '@',
            color: 'teal',
            questions: 60,
            objectives: [
                'Apply principles and theories of teaching and learning',
                'Use child and adolescent development to guide instruction',
                'Apply educational psychology and the facilitation of learning',
                'Design and implement appropriate teaching strategies and methods',
                'Develop and organize curriculum and learning plans',
                'Construct and interpret assessments of learning',
                'Integrate educational technology into instruction',
                'Apply the historical, social, and philosophical foundations of education',
                "Uphold professional ethics, values, and the teacher's role",
                'Apply relevant laws and the Code of Ethics for Professional Teachers',
                'Practice guidance, counseling, and classroom management',
            ],
            scope: [
                'Principles and strategies of teaching',
                'Child and adolescent development',
                'Facilitating learning and educational psychology',
                'Curriculum development',
                'Assessment and evaluation of learning',
                'Educational technology',
                'Social, historical, and philosophical foundations of education',
                'Field study and practice teaching',
                'Guidance and counseling',
                'Classroom management',
                'Professional ethics and the Code for Professional Teachers',
                'Teaching profession and relevant laws',
            ],
        },
    ],
    examConfig: {
        totalQuestions: 100,
        difficultyMix: {easy: 25, medium: 40, hard: 25, very_hard: 10},
        timeLimit: 240,
        passingPercentage: 75,
    },

    theme: {primary: EMERALD, secondary: TEAL, accent: ACCENT.amber},

    branding: {
        siteName: 'LET Simulator',
        siteUrl: 'https://www.simtest.uk',
        emailFrom: 'LET Simulator <noreply@simtest.uk>'
    },
    home: {
        badge: 'Coming soon',
        heroHeadline: 'Review for the Licensure Examination for Teachers',
        heroHighlight: 'LET',
        heroSubheadline: 'Master General Education and Professional Education with realistic, board-style practice tests.',
        heroStats: [
            {label: 'Areas', value: '2'},
            {label: 'Questions', value: '100'},
            {label: 'Passing', value: '75%'},
        ],
        features: [
            {
                icon: '🚑',
                title: 'Realistic simulation',
                description: 'Timed, board-style practice across General and Professional Education.'
            },
            {
                icon: '🤱',
                title: 'Instant scoring',
                description: 'See your score and per-area breakdown the moment you submit.'
            },
            {icon: '🤱', title: 'Smart analytics', description: 'Track progress over time and surface your weak areas.'},
            {
                icon: '🖤',
                title: 'Focused review',
                description: 'Read the correct answer and explanation for every item.'
            },
        ],
        faq: [
            {
                question: 'What does the LET cover?',
                answer: 'General Education and Professional Education, plus a specialization area for secondary teachers.'
            },
            {
                question: 'What score do I need to pass?',
                answer: 'A general average of 75% with no rating below the required minimum; confirm the current rules with the PRC.'
            },
            {
                question: 'Is this affiliated with the PRC?',
                answer:
                    'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Professional Regulation Commission or the Board of Professional Teachers.'
            },
        ],
    },
    seo: {
        titleSuffix: ' | LET Simulator',
        landingTitle: 'LET Simulator – Licensure Examination for Teachers Reviewer',
        defaultDescription: 'Prepare for the LET with realistic General and Professional Education practice exams.',
        keywords: ['LET reviewer', 'board exam for teachers', 'LET practice test'],
    },

    chrome: {
        brandGlyph: '🚬',
        footerTagline: 'Full-length LET practice across General and Professional Education – built to help future teachers pass the board and earn their license.',
    }
}
