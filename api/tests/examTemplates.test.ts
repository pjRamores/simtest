import { describe, expect, it } from 'vitest';
import { DEFAULT_EXAM_TEMPLATE_ID, EXAM_TEMPLATE_IDS, isValidExamTemplateId, resolveExamTemplateId } from '@simtest/shared';

describe('resolveExamTemplateId', () => {
  it('falls back to the default template when no mapping is set', () => {
    expect(resolveExamTemplateId(undefined, 'upcat', 'college_admission')).toBe(DEFAULT_EXAM_TEMPLATE_ID);
    expect(resolveExamTemplateId({}, 'upcat', 'college_admission')).toBe(DEFAULT_EXAM_TEMPLATE_ID);
  });

  it('uses the global default when set', () => {
    expect(resolveExamTemplateId({ default: 'continuous' }, 'upcat', 'college_admission')).toBe('continuous');
  });

  it('prefers per-category over global default', () => {
    expect(resolveExamTemplateId({ default: 'sectioned', byCategory: { college_admission: 'continuous' } }, 'upcat', 'college_admission')).toBe('continuous');
  });

  it('prefers per-slug over per-category and default (highest precedence)', () => {
    expect(
      resolveExamTemplateId(
        {
          default: 'sectioned',
          byCategory: { college_admission: 'sectioned' },
          bySlug: { upcat: 'continuous' },
        },
        'upcat',
        'college_admission',
      ),
    ).toBe('continuous');
  });

  it('ignores unknown ids and falls back to the resolved default', () => {
    expect(resolveExamTemplateId({ default: 'continuous', bySlug: { upcat: 'does-not-exist' } }, 'upcat', 'college_admission')).toBe('continuous');
  });

  it('validates template ids', () => {
    expect(isValidExamTemplateId('sectioned')).toBe(true);
    expect(isValidExamTemplateId('continuous')).toBe(true);
    expect(isValidExamTemplateId('nope')).toBe(false);
    expect(isValidExamTemplateId(undefined)).toBe(false);
    expect(EXAM_TEMPLATE_IDS).toContain(DEFAULT_EXAM_TEMPLATE_ID);
  });
});
