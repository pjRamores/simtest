import type { ExamDefinition } from './types.js';
import { ACCENT, FOREST, MAROON } from './palettes.js';

/**
 * UPCAT – the reference exam.
 *
 * Captures every value that used to be hardcoded across the app: the four
 * subject areas, the 100-question distribution, the maroon/forest/gold
 * theme, the "UPCAT Simulator" branding, and the landing copy + FAQ.
 */

export const UPCAT_EXAM: ExamDefinition = {
  id: 'upcat',
  slug: 'upcat',
  dbName: 'simtest_upcat',
  category: 'college_admission',
  name: 'UPCAT Simulator',
  shortName: 'UPCAT',
  fullExamName: 'University of the Philippines College Admission Test',
  tagline: 'Realistic practice exams for the UP College Admission Test.',
  isFullyImplemented: true,
  subjects: [
    {
        key: 'Language Proficiency',
        label: 'Language Proficiency',
        slug: 'language-proficiency',
        icon: '🏆',
        color: 'indigo',
        questions: 25,
        timeLimit: 45,
        description: 'English and Filipino grammar, usage, and vocabulary.',
        objectives: [
            'Identify and correct errors in English grammar, usage, and mechanics',
            'Apply subject-verb agreement, pronoun-antecedent agreement, and consistent verb tense',
            'Recognize correct sentence structure and fix run-ons, fragments, and misplaced modifiers',
            'Apply correct punctuation, capitalization, and mechanics',
            'Determine word meaning and choose precise vocabulary in context',
            'Interpret word analogies and relationships',
            'Demonstrate command of Filipino grammar (balarila) and gamit ng salita',
            'Apply correct Filipino vocabulary, idioms, at pagpapakahulugan',
            'Choose appropriate diction, tone, and register in English and Filipino',
        ],
        scope: [
            'English grammar and usage (agreement, tense, modifiers)',
            'Sentence correction and error identification',
            'Punctuation, capitalization, and mechanics',
            'Vocabulary in context and word choice',
            'Word analogies and relationships',
            'Filipino grammar (balarila) at gamit ng salita',
            'Filipino vocabulary, idioms, at pagpapakahulugan',
            'Diction, tone, and register',
        ],
        sampleQuestions: [
            {
                question: 'Choose the option that best completes the sentence: \u201CNeither the teacher nor the students __ ready for the sudden inspection.\u201D',
                options: ['was', 'were', 'is', 'has been'],
                correctIndex: 1,
                explanation: 'With \u201Cneither\u2026 nor,\u201D the verb agrees with the nearer subject. \u201CStudents\u201D is plural, so the correct verb is \u201Cwere.\u201D',
            },
        ],
    },
    {
      key: 'Mathematics',
      label: 'Mathematics',
      slug: 'mathematics',
      icon: '⊙',
      color: 'blue',
      questions: 30,
      timeLimit: 54,
      description: 'Arithmetic, algebra, geometry, and trigonometry.',
      objectives: [
        'Perform accurate operations on integers, fractions, decimals, and percentages',
        'Solve problems involving ratio, proportion, and rate',
        'Simplify and evaluate algebraic expressions',
        'Solve linear and quadratic equations, inequalities, and systems',
        'Analyze functions, sequences, and their graphs',
        'Apply properties of angles, triangles, polygons, and circles',
        'Compute perimeter, area, surface area, and volume',
        'Use the coordinate plane, distance, midpoint, and slope',
        'Apply trigonometric ratios and identities to solve for unknowns',
        'Interpret data and apply basic statistics and probability',
        'Translate and solve real-world word problems',
      ],
      scope: [
        'Arithmetic and number sense',
        'Fractions, decimals, percentages, ratio and proportion',
        'Algebra: expressions, equations, and inequalities',
        'Functions, sequences, and series',
        'Plane geometry (angles, triangles, polygons, circles)',
        'Solid geometry (surface area and volume)',
        'Coordinate geometry',
        'Trigonometry',
        'Data analysis, statistics, and probability',
        'Mathematical word problems',
      ],
      sampleQuestions: [
        {
          question: 'If 3x \u2212 7 = 2x + 5, what is the value of x?',
          options: ['2', '6', '12', '\u22122'],
          correctIndex: 2,
          explanation: 'Subtract 2x from both sides to get x \u2212 7 = 5, then add 7 to both sides: x = 12.',
        }
      ],
    },
    {
      key: 'Science',
      label: 'Science',
      slug: 'science',
      icon: '🔬',
      color: 'teal',
      questions: 25,
      timeLimit: 45,
      description: 'Biology, chemistry, physics, and earth science concepts and problem-solving.',
      objectives: [
        'Apply scientific concepts and principles to novel situations',
        'Analyze and interpret data, graphs, tables, and experimental setups',
        'Solve quantitative problems in physics and chemistry',
        'Demonstrate understanding of biological systems and processes',
        'Demonstrate understanding of earth and environmental science concepts',
      ],
      scope: [
        'Biology (cell biology, genetics, ecology, human body systems)',
        'Chemistry (matter, atomic structure, chemical reactions, solutions)',
        'Physics (mechanics, energy, electricity, waves and optics)',
        'Earth science (geology, weather, astronomy, environmental systems)',
        'Scientific method, data analysis, and experimentation',
      ],
      sampleQuestions: [
        {
          question: 'Which organelle is primarily responsible for producing most of a cell\u2019s ATP?',
          options: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'],
          correctIndex: 2,
          explanation: 'Mitochondria generate most of the cell\u2019s ATP through cellular respiration.',
        },
      ],
    },
    {
      key: 'Reading Comprehension',
      label: 'Reading Comprehension',
      slug: 'reading-comprehension',
      icon: '👣',
      color: 'amber',
      questions: 20,
      timeLimit: 36,
      description: 'Long-form passages with inference and main-idea questions.',
      objectives: [
        "Identify the main idea, thesis, and author's purpose",
        'Locate explicit details and supporting evidence',
        'Draw logical inferences and conclusions from the text',
        "Analyze the author's tone, attitude, and point of view",
        'Evaluate passage structure, organization, and rhetorical strategy',
        'Interpret vocabulary and figurative language in context',
        'Distinguish fact from opinion and identify assumptions',
      ],
      scope: [
        "Main idea, thesis, and author's purpose",
        'Explicit details and supporting evidence',
        'Inference and conclusion',
        "Author's tone, attitude, and point of view",
        'Passage structure and organization',
        'Rhetorical and persuasive strategies',
        'Vocabulary and figurative language in context',
        'Fact versus opinion and assumptions',
      ],
      sampleQuestions: [
        {
          question:
            'A passage states: \u201CThough the reform promised prosperity, its benefits reached only a fortunate few.\u201D The author\u2019s attitude toward the reform is best described as:',
          options: ['Enthusiastic', 'Skeptical', 'Indifferent', 'Confused'],
          correctIndex: 1,
          explanation:
            'The contrast word \u201Cthough\u201D and the phrase \u201Conly a fortunate few\u201D signal doubt about the reform\u2019s success, making \u201Cskeptical\u201D the best fit.',
        },
      ],
    },
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 60,
  },

  theme: {
    primary: MAROON,
    secondary: FOREST,
    accent: ACCENT.gold,
  },

  branding: {
    siteName: 'UPCAT Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'UPCAT Simulator <noreply@simtest.uk>',
    social: {
      facebook: 'https://facebook.com/simtest',
      twitter: 'https://twitter.com/simtest',
    },
  },

  home: {
    badge: 'Built for serious UPCAT prep',
    heroHeadline: 'Ace the UPCAT with Realistic Practice Exams',
    heroHighlight: 'UPCAT',
    heroSubheadline: 'Thousands of questions across all subject areas. Track your progress. Know your strengths and weaknesses.',
    heroStats: [
      { label: 'Subjects', value: '4' },
      { label: 'Questions', value: '1,000+' },
      { label: 'Practice Modes', value: '2+' },
    ],
    faq: [
      {
        question: 'What is the UPCAT?',
        answer:
          'The UPCAT (University of the Philippines College Admission Test) is the entrance examination administered by the University of the Philippines to applicants seeking admission to its undergraduate programs. It assesses aptitude in Language Proficiency, Mathematics, Science, and Reading Comprehension.',
      },
      {
        question: 'How many questions are on the UPCAT?',
        answer:
          'The UPCAT consists of roughly 200 multiple-choice questions distributed across four subtests. Each subtest is timed independently and contributes to the composite University Predicted Grade (UPG) used in admissions.',
      },
      {
        question: 'What subjects does the UPCAT cover?',
        answer:
          'The exam covers four subject areas: Language Proficiency (English and Filipino grammar and usage), Mathematics (arithmetic through trigonometry), Science (biology, chemistry, physics, and earth science), and Reading Comprehension (long-form passages with inference and main-idea questions).',
      },
      {
        question: 'How can I prepare for the UPCAT?',
        answer:
          'The most effective preparation combines spaced practice with realistic, timed simulations. Use UPCAT Simulator to take full-length mock exams under exam conditions, then drill weak subtopics with the practice mode and review explanations for every question you missed.',
      },
      {
        question: 'How do I get started with UPCAT Simulator?',
        answer:
          'Create an account in under a minute to access practice questions, mock exams, analytics, and review tools. You can begin with a quick setup and start practicing right away.',
      },
      {
        question: 'How is the score calculated?',
        answer:
          'Each mock exam reports raw correct/incorrect counts per subject area and an overall percentage. Your dashboard tracks accuracy trends, time-per question, and subtopic mastery so you can target your weakest areas.',
      },
      {
        question: 'Is this affiliated with the University of the Philippines?',
        answer:
          'No. UPCAT Simulator is an independent study tool. It is not affiliated with, endorsed by, or connected to the University of the Philippines or the official UPCAT examination.',
      },
    ],
  },

  seo: {
    titleSuffix: ' | UPCAT Simulator',
    landingTitle: 'UPCAT Simulator — Practice Exams for UP College Admission Test',
    defaultDescription: 'Prepare for the UPCAT with thousands of realistic practice questions. Track your progress, identify weak areas, and boost your confidence.',
    keywords: ['UPCAT reviewer', 'UPCAT practice test', 'UPCAT simulator', 'UPCAT online review', 'UPCAT reviewer online', 'UP admission test reviewer'],
  },

  chrome: {
    brandLabel: 'UPCAT Simulator',
    brandGlyph: '*',
    footerTagline: 'Realistic, timed UPCAT practice with instant scoring and analytics — built to help UP hopefuls walk into exam day prepared.',
    footerDisclaimer: 'Not affiliated with, endorsed by, or connected to the University of the Philippines or the official UPCAT examination.',
    madeInText: 'for future UP students',
  },
}
