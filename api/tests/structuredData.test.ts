import { describe, expect, it } from 'vitest';
import { blogPostingSchema, breadcrumbSchema, courseSchema, faqSchema, organizationSchema, webApplicationSchema } from '@simtest/shared';

describe('structured data builders', () => {
  it('organizationSchema returns valid schema.org Organization', () => {
    const data = organizationSchema() as Record<string, unknown>;
    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('EducationalOrganization');
    expect(data.name).toBe('SimTest');
    expect(typeof data.url).toBe('string');
    expect(Array.isArray(data.sameAs)).toBe(true);
  });

  it('webApplicationSchema embeds aggregate rating and free-of-charge offer', () => {
    const data = webApplicationSchema() as Record<string, unknown>;
    expect(data['@type']).toBe('WebApplication');
    expect((data.offsets as Record<string, unknown>).price).toBe('0');
    expect((data.offsets as Record<string, unknown>).priceCurrency).toBe('PHP');
    const rating = data.aggregateRating as Record<string, unknown>;
    expect(rating['@type']).toBe('AggregateRating');
    expect(typeof rating.ratingValue).toBe('string');
  });

  it('faqSchema wraps each item in Question / Answer entities', () => {
    const data = faqSchema([
      { question: 'Q1?', answer: 'A1.' },
      { question: 'Q2?', answer: 'A2.' },
    ]) as Record<string, unknown>;
    expect(data['@type']).toBe('FAQPage');
    const list = data.mainEntity as Array<Record<string, unknown>>;
    expect(list).toHaveLength(2);
    expect(list[0]['@type']).toBe('Question');
    expect(list[0].name).toBe('Q1?');
    expect((list[0].acceptedAnswer as Record<string, unknown>)['@type']).toBe('Answer');
    expect((list[0].acceptedAnswer as Record<string, unknown>).text).toBe('A1.');
  });

  it('breadcrumbSchema numbers items from 1 and resolves URLs', () => {
    const site = 'https://example.com';
    const data = breadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'Subjects', path: '/' },
        { name: 'Math', path: '/subjects/mathematics' },
      ],
      site,
    ) as Record<string, unknown>;
    expect(data['@type']).toBe('BreadcrumbList');
    const items = data.itemListElement as Array<Record<string, unknown>>;
    expect(items).toHaveLength(3);
    expect(items[0].position).toBe(1);
    expect(items[2].position).toBe(3);
    expect(items[2].item).toBe('https://example.com/subjects/mathematics');
  });

  it('courseSchema includes a default provider', () => {
    const data = courseSchema({
      name: 'UPCAT Math',
      description: '...',
      url: 'https://example.com/subjects/mathematics',
    }) as Record<string, unknown>;
    expect(data['@type']).toBe('Course');
    expect(typeof data.provider).toBe('object');
  });

  it('blogPostingSchema produces a publisher block with an ImageObject logo', () => {
    const data = blogPostingSchema({
      title: 'How to Pass UPCAT',
      description: '...',
      url: 'https://example.com/blog/post',
      authorName: 'Sample Author',
      datePublished: '2026-01-15T00:00:00.000Z',
    }) as Record<string, unknown>;
    expect(data['@type']).toBe('BlogPosting');
    expect(data.headline).toBe('How to Pass UPCAT');
    const publisher = data.publisher as Record<string, unknown>;
    expect(publisher['@type']).toBe('Organization');
    expect((publisher.logo as Record<string, unknown>)['@type']).toBe('ImageObject');
    expect(data.dateModified).toBe(data.datePublished);
  });
});
