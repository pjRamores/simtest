import type { ExamDefinition } from './types.js';
import { ACCENT, CYAN, TEAL } from './palettes.js';

/** TESDA CSS NC II - Computer Systems Servicing NC II (skills certification). */
export const TESDA_CSS_EXAM: ExamDefinition = {
  id: 'tesda-css',
  slug: 'tesda-css',
  dbName: 'me_tesda_css',
  category: 'skills_certification',
  name: 'CSS NC II Simulator',
  shortName: 'CSS NC II',
  fullExamName: 'TESDA Computer Systems Servicing NC II Assessment',
  tagline: 'Pass your TESDA Computer Systems Servicing assessment.",
  isFullyImplemented: false,
}
subjects: [
  {
    key: 'Installing Computer Systems',
    label: 'Installing Computer Systems',
    slug: 'installing-computer-systems',
    icon: '📧',
    color: 'cyan',
    questions: 20,
    description: 'Assembling hardware and installing operating systems and drivers.',
  },
  {
    key: 'Setting Up Networks',
    label: 'Setting Up Networks',
    slug: 'setting-up-networks',
    icon: '🌙',
    color: 'teal',
    questions: 20,
    description: 'Cabling, IP configuration, and network device setup.',
  },
  {
    key: 'Configuring Computer Systems',
    label: 'Configuring Computer Systems',
    slug: 'configuring-computer-systems',
    icon: '📧',
    color: 'cyan',
    questions: 20,
    description: 'Client/server settings, sharing, and access control.',
  },
  {
    key: 'Maintaining and Repairing',
    label: 'Maintaining & Repairing',
    slug: 'maintaining-and-repairing',
    icon: '🩸',
    color: 'teal',
    questions: 20,
    description: 'Diagnostics, preventive maintenance, and safety.',
  }
]


examConfig: {
  totalQuestions: 80,
  difficultyMix: { easy: 30, medium: 40, hard: 25, very_hard: 5 },
  timeLimit: 120,
  passingPercentage: 75,
},

objectives: [
  'Plan and prepare for installation of computer systems and networks.',
  'Assemble and disassemble computer hardware components safely.',
  'Install operating systems, device drivers, and application software.',
  'Prepare and use hand tools and materials according to task requirements.',
  'Interpret and apply networking cabling standards and prepare network cables.',
  'Install network devices, cabling, and connectors.',
  'Configure IP addressing, subnetting, and basic network settings.',
  'Configure client and server systems, file/printer sharing, and user access control.',
  'Set up and configure routers, switches, and wireless access points.',
  'Test and verify connectivity of installed computer systems and networks.',
  'Diagnose and troubleshoot hardware, software, and network faults.',
  'Perform preventive maintenance and clean-up of computer systems.',
  'Repair or replace defective components and restore system operation.',
  'Apply data backup, restore, and basic security configuration.',
  'Observe occupational health and safety (OHS) and 5S workplace practices.',
]

scope: [
  'Install Computer Systems and Networks: plan and prepare for installation',
  'Install Computer Systems and Networks: assemble/disassemble hardware components',
  'Install Computer Systems and Networks: install operating systems, drivers, and applications',
  'Install Computer Systems and Networks: use hand tools and materials safely',
  'Set Up Computer Networks: prepare network cables and connectors (cabling standards)',
  'Set Up Computer Networks: install network devices and media',
  'Set Up Computer Networks: assign IP addressing and configure network settings',
  'Set Up Computer Networks: test and verify network connectivity',
  'Configure Computer Systems and Networks: configure client and server settings',
  'Configure Computer Systems and Networks: set up file and printer sharing and user access control',
  'Configure Computer Systems and Networks: configure routers, switches, and wireless access points',
  'Configure Computer Systems and Networks: apply security and data backup/restore settings',
  'Maintain and Repair Computer Systems and Networks: diagnose hardware, software, and network faults',
  'Maintain and Repair Computer Systems and Networks: perform preventive maintenance and clean-up',
  'Maintain and Repair Computer Systems and Networks: repair or replace defective components',
  'Maintain and Repair Computer Systems and Networks: inspect and test repaired systems',
  'Occupational health and safety (OHS) and 5S workplace practices',
]

theme: { primary: CYAN, secondary: TEAL, accent: ACCENT.amber },

branding: [
  siteName: 'CSS NC II Simulator',
  siteUrl: 'https://www.simtest.uk',
  emailFrom: 'CSS NC II Simulator <noreply@simtest.uk>',
]
{
  home: {
    badge: 'Coming soon',
    heroHeadline: 'Prepare for Computer Systems Servicing NC II',
    heroHighlight: 'CSS NC II',
    heroSubheadline: 'Competency-based practice across installing, networking, configuring, and maintaining computer systems for your TESDA assessment.',
    heroStats: [
      { label: 'Core Units', value: '4' },
      { label: 'Questions', value: '80' },
      { label: 'Passing', value: '75%' },
    ],
    features: [
      { icon: '⊗', title: 'Competency-aligned', description: 'Practice items mapped to the CSS NC II units of competency.' },
      { icon: '❤', title: 'Instant scoring', description: 'See your score and per-unit breakdown immediately.' },
      { icon: '❶', title: 'Skill analytics', description: 'Track readiness across each core competency.' },
      { icon: '☑', title: 'Explained answers', description: 'Review the reasoning behind every item.' },
    ],
    faq: [
      {
        question: 'What is CSS NC II?',
        answer: 'Computer Systems Servicing NC II is a TESDA national certificate covering installing, setting up networks for, configuring, and maintaining computer systems.',
      },
      {
        question: 'What does the assessment involve?',
        answer: 'It combines written knowledge questions with a hands-on demonstration; this simulator focuses on the written/knowledge component.',
      },
      {
        question: 'How should I prepare?', answer: 'Practice each unit of competency under timed conditions and review the explanation for every question you miss.' },
      {
        question: 'Is this affiliated with TESDA?',
        answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to the Technical Education and Skills Development Authority.',
      },
    ],
  },
  seo: {
    titleSuffix: ' | CSS NC II Simulator',
    landingTitle: 'CSS NC II Simulator — TESDA Computer Systems Servicing Practice',
    defaultDescription: 'Practice for the TESDA Computer Systems Servicing NC II assessment with realistic, competency-based mock tests.',
    keywords: ['CSS NC II reviewer', 'TESDA computer servicing', 'CSS NC2 practice test', 'computer systems servicing reviewer'],
  },
  chrome: {
    brandGlyph: '🔍',
    footerTagline: 'Competency-based CSS NC II practice across installation, networking, configuration, and maintenance — built to help you pass your TESDA assessment.',
  },
}
}；