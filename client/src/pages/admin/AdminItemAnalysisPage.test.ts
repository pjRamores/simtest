import { describe, expect, it } from 'vitest';
import { buildItemAnalysisParams } from './AdminItemAnalysisPage';

describe('item analysis filters', () => {
  it('omits empty optional filters', () => {
    expect(
      buildItemAnalysisParams({
        period: 'month',
        setId: '',
        subjectArea: '',
        difficulty: '',
        warning: '',
        page: 2,
      }),
    ).toEqual({
      period: 'month',
      page: 2,
      limit: 25,
      setId: undefined,
      subjectArea: undefined,
      difficulty: undefined,
      warning: undefined,
    });
  });

  it('serializes selected server filters', () => {
    expect(
      buildItemAnalysisParams({
        period: 'year',
        setId: 'set-1',
        subjectArea: 'Science',
        difficulty: 'hard',
        warning: 'poor_discrimination',
        page: 1,
      }),
    ).toMatchObject({
      period: 'year',
      setId: 'set-1',
      subjectArea: 'Science',
      difficulty: 'hard',
      warning: 'poor_discrimination',
    });
  });
});
