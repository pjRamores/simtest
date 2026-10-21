import type { ExamDefinition } from './types.js';
import { ACCENT, BLUE, SKY } from './palettes.js';

/** Azure AZ-900 - Microsoft Azure Fundamentals (professional certification). */
export const AZURE_FUNDAMENTALS_EXAM: ExamDefinition = {
  id: 'azure-az900',
  slug: 'azure-az900',
  dbName: 'me_azure_az900',
  category: 'professional_certification',
  name: 'Azure Fundamentals Simulator',
  shortName: 'AZ-900',
  fullExamName: 'Microsoft Certified: Azure Fundamentals (AZ-900)',
  tagline: 'Earn your foundational Microsoft Azure certification.',
  isFullyImplemented: false,
}
subjects: [
  {
    key: 'Cloud Concepts',
    label: 'Cloud Concepts',
    slug: 'cloud-concepts',
    icon: '🏆',
    color: 'sky',
    questions: 25,
    description: 'Cloud models, benefits, and shared responsibility.',
  },
  {
    key: 'Azure Architecture and Services',
    label: 'Azure Architecture & Services',
    slug: 'azure-architecture-and-services',
    icon: '🏆',
    color: 'blue',
    questions: 35,
    description: 'Core resources, compute, networking, and storage.',
  },
  {
    key: 'Azure Management and Governance',
    label: 'Azure Management & Governance',
    slug: 'azure-management-and-governance',
    icon: '🏆',
    color: 'sky',
    questions: 40,
    description: 'Cost management, SLAs, governance, and monitoring.',
  },
]

examConfig: {
  totalQuestions: 60,
  difficultyMix: [ easy: 30, medium: 45, hard: 20, very_hard: 5 ],
  timeLimit: 60,
  passingPercentage: 70,
},

objectives: [
  'Define cloud computing and describe its core characteristics.',
  'Describe the benefits of cloud computing: high availability, scalability, elasticity, agility, and disaster recovery.',
  'Compare capital expenditure (CapEx) and operational expenditure (OpEx) and the consumption-based model.',
  'Describe the shared responsibility model between the cloud provider and customer.',
  'Describe cloud deployment models: public, private, and hybrid cloud.',
  'Compare cloud service models: infrastructure (IaaS), platform (PaaS), and software (SaaS).',
  'Describe core Azure architectural components: regions, region pairs, availability zones, and datacenters.',
  'Explain Azure resources, resource groups, subscriptions, and management groups.',
  'Describe Azure compute services: virtual machines, containers, Azure App Service, and Azure Functions.',
  'Describe Azure networking services: virtual networks, VPN Gateway, ExpressRoute, and DNS.',
  'Describe Azure storage services, tiers, redundancy options, and data migration tools.',
  'Describe Azure identity, access, and security features including Microsoft Entra ID and MFA.',
  'Explain authentication, authorization, conditional access, and role-based access control (RBAC).',
  'Describe Azure cost management tools, the pricing and TCO calculators, and factors affecting cost.',
  'Describe governance and compliance features: Azure Policy, resource locks, and tags.',
  'Describe features and tools for managing and deploying Azure resources (portal, CLI, PowerShell, ARM/Bicep).',
  'Describe monitoring tools: Azure Advisor, Azure Monitor, and Service Health.',
  'Describe Azure service-level agreements (SLAs) and service lifecycle.',
]

scope: [
  'Cloud concepts: definition and benefits of cloud computing (availability, scalability, elasticity, agility, disaster recovery)',
  'Cloud concepts: CapEx vs OpEx and the consumption-based model',
  'Cloud concepts: shared responsibility model',
  'Cloud concepts: cloud deployment models (public, private, hybrid)',
  'Cloud concepts: cloud service models (IaaS, PaaS, SaaS)',
  'Azure architecture and services: core architectural components (regions, region pairs, availability zones, datacenters)',
  'Azure architecture and services: resources, resource groups, subscriptions, management groups',
  'Azure architecture and services: compute (virtual machines, VM scale sets, containers, App Service, Azure Functions)',
  'Azure architecture and services: networking (virtual networks, VPN Gateway, ExpressRoute, DNS)',
  'Azure architecture and services: storage (accounts, tiers, redundancy, Blob/File/Queue/Table, migration tools)',
  'Azure architecture and services: identity, access, and security (Microsoft Entra ID, authentication, MFA, RBAC, conditional access)',
  'Azure management and governance: cost management (pricing calculator, TCO calculator, cost factors, cost management tools)',
  'Azure management and governance: governance and compliance (Azure Policy, resource locks, tags, Service Trust Portal)',
  'Azure management and governance: tools for managing and deploying resources (portal, Cloud Shell, CLI, PowerShell, ARM templates, Bicep)',
  'Azure management and governance: monitoring (Azure Advisor, Azure Monitor, Log Analytics, Service Health)',
  'Azure management and governance: service-level agreements (SLAs) and service lifecycle',
]

theme: { primary: SKY, secondary: BLUE, accent: ACCENT.amber },

branding: {
  siteName: 'Azure Fundamentals Simulator',
  siteUrl: 'https://www.simtest.uk',
  emailFrom: 'AZ-900 Simulator <noreply@simtest.uk>',
},

home: {
  badge: 'Coming soon',
  heroHeadline: 'Prepare for Microsoft Azure Fundamentals',
  heroHighlight: 'AZ-900',
  heroSubheadline: 'Timed practice across cloud concepts, Azure services, and governance to help you pass the AZ-900 exam.',
  heroStats: [
    { label: 'Domains', value: '3' },
    { label: 'Questions', value: '60' },
    { label: 'Passing', value: '700/1000' },
  ],
  features: [
    { icon: '🏆', title: 'Real exam pacing', description: 'Practice AZ-900 style questions under a 60-minute clock.' },
    { icon: '🏆', title: 'Instant scoring', description: 'See your score and per-domain breakdown immediately.' },
    { icon: '🏆', title: 'Domain analytics', description: 'Track mastery across the three exam domains.' },
    { icon: '🏆', title: 'Explained answers', description: 'Understand why each option is correct or incorrect.' },
  ],
  faq: [
    { question: 'What does the AZ-900 exam cover?', answer: 'It covers cloud concepts, Azure architecture and services, and Azure management and governance.' },
    { question: 'What score do I need to pass?', answer: 'Microsoft exams are scored on a scale to 1000, and a score of 700 or higher is required to pass.' },
    { question: 'Do I need technical experience?', answer: 'No. AZ-900 is a foundational certification suitable for those new to the cloud, though basic IT familiarity helps.' },
    { question: 'Is this affiliated with Microsoft?', answer: 'No. This is an independent study tool and is not affiliated with, endorsed by, or connected to Microsoft.' },
  ],
},
seo: {
  titleSuffix: ' | Azure Fundamentals Simulator',
  landingTitle: 'AZ-900 Simulator – Practice for Microsoft Azure Fundamentals',
  defaultDescription: 'Practice for the Microsoft Azure Fundamentals (AZ-900) certification with realistic, timed mock exams and explanations.',
  keywords: ['AZ-900 practice test', 'Azure Fundamentals reviewer', 'AZ 900 exam questions', 'Azure certification practice'],
},

chrome: {
  brandGlyph: '●',
  footerTagline: 'Realistic AZ-900 practice across cloud concepts, Azure services, and governance — built to help you earn your Azure Fundamentals badge.',
  madeInText: 'for future cloud pros',
},
};