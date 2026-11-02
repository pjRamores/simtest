import { describe, expect, it } from 'vitest';
import { BLOG_LIST_PAGE_SIZE, BLOG_STATUSES, estimateReadMinutes, isValidBlogSlug, slugifyBlogTitle } from '@simtest/shared';

describe('shared/blog', () => {
  it('BLOG_STATUSES contains exactly draft and published', () => {
    expect([...BLOG_STATUSES]).toEqual(['draft', 'published']);
  });

  it('BLOG_LIST_PAGE_SIZE is a positive integer', () => {
    expect(BLOG_LIST_PAGE_SIZE).toBeGreaterThan(0);
    expect(Number.isInteger(BLOG_LIST_PAGE_SIZE)).toBe(true);
  });

  describe('isValidBlogSlug', () => {
    it('accepts hyphenated lowercase slugs', () => {
      expect(isValidBlogSlug('hello-world')).toBe(true);
      expect(isValidBlogSlug('a')).toBe(true);
      expect(isValidBlogSlug('upcat-tips-2026')).toBe(true);
    });
    it('rejects empty, uppercase, leading/trailing dashes, doubled dashes', () => {
      expect(isValidBlogSlug('')).toBe(false);
      expect(isValidBlogSlug('Hello')).toBe(false);
      expect(isValidBlogSlug('-leading')).toBe(false);
      expect(isValidBlogSlug('trailing-')).toBe(false);
      expect(isValidBlogSlug('double--dash')).toBe(false);
      expect(isValidBlogSlug('has spaces')).toBe(false);
      expect(isValidBlogSlug('with_underscore')).toBe(false);
    });
    it('rejects slugs longer than 120 chars', () => {
      expect(isValidBlogSlug('a'.repeat(121))).toBe(false);
      expect(isValidBlogSlug('a'.repeat(120))).toBe(true);
    });
  });

  describe('slugifyBlogTitle', () => {
    it('lowercases and replaces non-alnum with single hyphens', () => {
      expect(slugifyBlogTitle('Hello, World!')).toBe('hello-world');
      expect(slugifyBlogTitle(' UPCAT Tips  ')).toBe('upcat-tips');
    });
    it('strips diacritics', () => {
      expect(slugifyBlogTitle('Café Tips')).toBe('cafe-tips');
    });
    it("falls back to 'post' when nothing usable", () => {
      expect(slugifyBlogTitle('!!!')).toBe('post');
      expect(slugifyBlogTitle('')).toBe('post');
    });
  });

  describe('estimateReadMinutes', () => {
    it('returns at least 1', () => {
      expect(estimateReadMinutes('hi')).toBe(1);
      expect(estimateReadMinutes('')).toBe(1);
    });
    it('scales with word count', () => {
      const text = 'word'.repeat(660); // 660 words / 220 wpm = 3
      expect(estimateReadMinutes(text)).toBe(3);
    });
  });
});
