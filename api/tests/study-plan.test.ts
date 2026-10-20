import { describe, expect, it } from 'vitest';
import { assessSubjectNeeds, calculateStudyDays, determineLevel, normalizeStudyPlanParameters } from '../src/studyPlan.js';

describe('study plan helpers', () => {
  it('determines levels correctly', () => {
    expect(determineLevel(0)).toBe('beginner');
    expect(determineLevel(40)).toBe('beginner');
    expect(determineLevel(41)).toBe('intermediate');
    expect(determineLevel(70)).toBe('intermediate');
    expect(determineLevel(71)).toBe('advanced');
  });

  it('calculates study days with weekday preferences', () => {
    const params = normalizeStudyPlanParameters({
      startDate: '2026-01-05T00:00:00.000Z',
      targetExamDate: '2026-01-18T00:00:00.000Z',
      studyDaysPerWeek: [1, 2, 3, 4, 5],
      includeBreakDays: false,
      availableHoursPerDay: 2,
    });

    const days = calculateStudyDays(params);
    expect(days.length).toBeGreaterThanOrEqual(9);
    expect(days.length).toBeLessThanOrEqual(11);
  });
});

it('allocates more time to weaker subjects', () => {
  const params = normalizeStudyPlanParameters({
    availableHoursPerDay: 2,
    studyDaysPerWeek: [1, 2, 3, 4, 5],
    includeBreakDays: false,
    startDate: '2026-03-01T00:00:00.000Z',
  });

  const needs = assessSubjectNeeds(
    {
      overall: 62,
      bySubject: [
        {
          subjectArea: 'Mathematics',
          score: 35,
          level: 'beginner',
          weakSubtopics: ['Quadratics'],
          strongSubtopics: [],
        },
        {
          subjectArea: 'Science',
          score: 82,
          level: 'advanced',
          weakSubtopics: [],
          strongSubtopics: ['Cells'],
        },
        {
          subjectArea: 'Language Proficiency',
          score: 70,
          level: 'intermediate',
          weakSubtopics: [],
          strongSubtopics: [],
        },
        {
          subjectArea: 'Reading Comprehension',
          score: 61,
          level: 'intermediate',
          weakSubtopics: [],
          strongSubtopics: [],
        },
        ],
        recommendedPlanDuration: 8,
        recommendedDailyHours: 2,
      },
      params,
    });

    const math = needs.find((n) => n.subjectArea === 'Mathematics');
    const science = needs.find((n) => n.subjectArea === 'Science');
    expect(math?.timeAllocation ?? 0).toBeGreaterThan(science?.timeAllocation ?? 0);
  });
});