export { defineExam } from '../lib/exam-definer';

// Example usage
defineExam({
  name: 'Oracle Database SQL Certification',
  shortName: '1Z0-071',
  slug: 'oracle-database-sql',
  fullExamName: 'Oracle Database SQL',
  category: 'professional_certification',
  tagline: 'Master SQL queries and database operations.',
  hero: {
    title: 'Oracle Database SQL Certification',
    description: 'Prepare for the Oracle Database SQL certification exam with our comprehensive practice tests.',
  },
  subjects: [
    {
      name: 'SQL Basics',
      icon: '📊',
      color: '#3B82F6',
      questions: 15,
    },
    {
      name: 'Advanced Queries',
      icon: '🔍',
      color: '#10B981',
      questions: 15,
    },
    {
      name: 'Joins and Subqueries',
      icon: '🔗',
      color: '#8B5CF6',
      questions: 10,
    },
  ],
  objectives: [
    'Understand basic SQL syntax',
    'Use SELECT statements effectively',
    'Work with joins and subqueries',
    'Create and manage database objects',
  ],
  timeLimit: 90,
  passingPercentage: 70,
  statistics: {
    questions: 40,
    domains: 3,
    duration: 90,
    passRate: 70,
  },
  keywords: ['sql', 'oracle', 'database', 'certification'],
  footerTagline: 'Ace your Oracle Database SQL exam with our expertly crafted practice tests.',
});
