import type { ExamDefinition } from './types.js';
import { ACCENT, RED, ROSE } from './palettes.js';

/** NLE – Nursing Licensure Examination (licensure). */
export const NLE_EXAM: ExamDefinition = {
  id: 'nle',
  slug: 'nle',
  dbName: 'simtest_nle',
  category: 'licensure',
  name: 'Nursing Licensure Exam Simulator',
  shortName: 'NLE',
  fullExamName: 'Philippine Nurse Licensure Examination',
  tagline: 'Pass the board and earn your nursing license.',
  isFullyImplemented: false,
  subjects: [
    {
      key: 'Foundations of Nursing',
      label: 'Foundations of Nursing',
      slug: 'foundations-of-nursing',
      icon: '%',
      color: 'red',
      questions: 20,
      description: 'Fundamentals, ethics, and community health nursing.',
      objectives: [
        'Apply fundamental nursing concepts, skills, and procedures',
        'Use the nursing process across care settings',
        'Uphold legal, ethical, and professional standards',
        'Apply nursing jurisprudence and the Code of Ethics',
        'Deliver community and public health nursing care',
        'Promote health, wellness, and disease prevention',
        'Practice infection control, safety, and vital-sign assessment',
        'Apply theoretical foundations and nursing research concepts',
      ],
      scope: [
        'Fundamentals of nursing',
        'Nursing process',
        'Nursing ethics and jurisprudence',
        'Professional standards and roles',
        'Community and public health nursing',
        'Health promotion and disease prevention',
        'Infection control and safety',
        'Vital signs and physical assessment',
        'Theoretical foundations and nursing research',
      ],
    },
    {
      key: 'Maternal and Child Nursing',
      label: 'Maternal & Child Nursing',
      slug: 'maternal-and-child-nursing',
      icon: '@',
      color: 'rose',
      questions: 20,
      description: 'Care of mother, newborn, and childbearing family.',
      objectives: [
        'Provide care across pregnancy, labor, and delivery',
        'Deliver postpartum and breastfeeding care',
        'Assess and care for the newborn and infant',
        'Support child growth, development, and immunization',
        'Identify and manage high-risk pregnancy conditions',
        'Care for common pediatric illnesses and disorders',
        'Support the childbearing and childrearing family',
        'Apply principles of reproductive and family health',
      ],
      scope: [
        'Antepartum care',
        'Intrapartum care and labor',
        'Postpartum care',
        'Newborn and infant care',
        'Child growth and development',
        'Immunization',
        'High-risk pregnancy',
        'Common pediatric conditions',
        'Reproductive and family health',
      ],
    },
    {
      key: 'Medical-Surgical Nursing',
      label: 'Medical-Surgical Nursing',
      slug: 'medical-surgical-nursing',
      icon: '$',
      color: 'pink',
      questions: 40,
      description: 'Care of clients with physiologic and psychosocial alterations.',
      objectives: [
        'Assess clients with acute and chronic illnesses',
        'Manage care for disorders of major body systems',
        'Apply pathophysiology to plan nursing care',
        'Provide safe perioperative and postoperative care',
        'Apply pharmacology and safe medication administration',
        'Maintain fluid, electrolyte, and acid-base balance',
        'Prioritize care for critically ill and emergency clients',
        'Support oncologic, immunologic, and end-of-life care',
      ],
      scope: [
        'System disorders and pathophysiology',
        'Cardiovascular, respiratory, and renal disorders',
        'Endocrine, gastrointestinal, and neurologic disorders',
        'Perioperative nursing',
        'Pharmacology',
        'Fluid, electrolyte, and acid-base balance',
        'Critical care and emergency nursing',
        'Oncology and immunology',
        'End-of-life care',
      ],
    },
    {
      key: 'Psychiatric Nursing',
      label: 'Psychiatric Nursing',
      slug: 'psychiatric-nursing',
      icon: '@',
      color: 'crimson',
      questions: 20,
      description: 'Care of clients with maladaptive behavior and mental health needs.',
      objectives: [
        'Apply therapeutic communication techniques',
        'Assess and care for clients with mental disorders',
        'Manage crisis, stress, and maladaptive behavior',
        'Recognize defense and coping mechanisms',
        'Administer psychopharmacologic care safely',
        'Support clients with substance use and abuse issues',
        'Promote mental health and therapeutic relationships',
      ],
      scope: [
        'Therapeutic communication',
        'Therapeutic nurse-client relationship',
        'Psychiatric disorders',
        'Anxiety, mood, and psychotic disorders',
        'Crisis and stress management',
        'Coping and defense mechanisms',
        'Psychopharmacology',
        'Substance use and abuse',
        'Mental health promotion',
      ],
    },
  ],
  examConfig: {
    totalQuestions: 100,
    difficultyMix: { easy: 25, medium: 40, hard: 25, very_hard: 10 },
    timeLimit: 180,
    passingPercentage: 75,
  },

  theme: { primary: RED, secondary: ROSE, accent: ACCENT.amber },

  branding: {
    siteName: 'Nursing Licensure Exam Simulator',
    siteUrl: 'https://www.simtest.uk',
    emailFrom: 'NLE Simulator <noreply@simtest.uk>',
  },

  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for the Nurse Licensure Examination',
    heroHighlight: 'NLE',
    heroSubheadline: 'Timed practice across the core nursing subject areas to help you pass the board and earn your PRC license.',
    heroStats: [
      { label: 'Test Areas', value: '5' },
      { label: 'Questions', value: '100' },
      { label: 'Passing', value: '75%' },
    ],
    features: [
      { icon: '◊', title: 'Board-style items', description: 'Practice situational nursing questions under realistic timing.' },
      { icon: '⋆', title: 'Instant scoring', description: 'Get your score and per-area breakdown the moment you submit.' },
      { icon: '👩', title: 'Weak-area analytics', description: 'Track mastery across nursing subjects and focus your review.' },
      { icon: '⚠️', title: 'Rationalized review', description: 'See the rationale behind each correct and incorrect option.' },
    ],
    faq: [
      {
        question: 'What areas does the NLE cover?',
        answer:
          'The board spans foundations of nursing, maternal and child nursing, medical-surgical nursing, psychiatric nursing, and related care, distributed across test days.'
      },
      {
        question: 'What is the passing rate?',
        answer: 'A general weighted average of 75% with no rating below 60% in any test is typically required; confirm current rules with the PRC.'
      },
      {
        question: 'How should I review?',
        answer: 'Take full-length timed simulations, then rationalize every item you miss to strengthen clinical judgment.'
      },
      {
        question: 'Is this affiliated with the PRC?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Professional Regulation Commission or the Board of Nursing.'
      },
    ],
  },

  seo: {
    titleSuffix: ' | Nursing Licensure Exam Simulator',
    landingTitle: 'NLE Simulator – Practice for the Nurse Licensure Examination',
    defaultDescription: 'Practice for the Philippine Nurse Licensure Examination with realistic, timed, rationalized mock board exams.',
    keywords: ['NLE reviewer', 'nursing board exam reviewer', 'nurse licensure exam', 'NLE practice test'],
  },

  chrome: {
    brandGlyph: '%',
    footerTagline: 'Realistic, rationalized NLE practice across the core nursing areas — built to help future nurses pass the board and earn their license.'
  }
};
