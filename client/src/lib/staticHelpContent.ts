/**
 * _________________________________________________
 *  Static Help Content Loader
 *
 *  Loads help content from per-exam static assets
 *  (client/public/data/help/help-content.<slug>.json) with automatic fallback
 *  to the dynamic API if a snapshot is unavailable.
 *
 *  This provides:
 *  - Instant page loads (no network latency for help content)
 *  - Offline support
 *  - Reduced API pressure
 *  - Deterministic content (published snapshots)
 *
 * _________________________________________________
 */

import type { HelpArticle, HelpCategoryInfo } from '@simtest/shared';
import { getActiveExamSlug } from '@contexts/ExamContext';

export interface StaticHelpContent {
  version: number;
  publishedAt: string;
  publishedBy: string;
  meta: {
    totalArticles: number;
    totalCategories: number;
    lastUpdatedAt: string;
  };
  categories: (HelpCategoryInfo & { articleCount: number })[];
  articles: (HelpArticle & { wordCount: number; estimatedReadingMinutes: number })[];
}

interface SlugCache {
  content: StaticHelpContent | null;
  attempted: boolean;
  error: Error | null;
  inFlight: Promise<StaticHelpContent | null> | null;
}

/** Per-exam snapshot caches, keyed by exam slug. */
const caches = new Map<string, SlugCache>();

function cacheFor(slug: string): SlugCache {
  let cache = caches.get(slug);
  if (!cache) {
    cache = { content: null, attempted: false, error: null, inFlight: null };
    caches.set(slug, cache);
  }
  return cache;
}

/**
 * Fetch an exam's published help snapshot from
 * `client/public/data/help/help-content.<slug>.json`. Every exam (including
 * the default) has its own dedicated file; there is no shared fallback.
 */
async function fetchSnapshot(slug: string): Promise<StaticHelpContent | null> {
  try {
    const response = await fetch(`/data/help/help-content.${slug}.json`, {
      cache: 'no-store',
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return null;
    const content = (await response.json()) as StaticHelpContent;
    if (!content.version || !Array.isArray(content.categories) || !Array.isArray(content.articles)) {
      return null;
    }
    return content;
  } catch {
    return null;
  }
}
/**
 * Load static help content for the active exam from
 * `client/public/data/help/help-content.<slug>.json`. Returns null if not
 * found or on error (which triggers the dynamic API fallback in helpApi).
 */
export async function loadStaticHelpContent(forceReload = false): Promise<StaticHelpContent | null> {
    const slug = getActiveExamSlug();
    const cache = cacheFor(slug);

    if (forceReload) {
        cache.inFlight = null;
    }

    // Return cached content if already loaded
    if (cache.content && !forceReload) {
        return cache.content;
    }

    // Reuse an active fetch so concurrent callers don't trigger duplicate requests.
    if (cache.inFlight && !forceReload) {
        return cache.inFlight;
    }

    // Prevent repeated failed attempts
    if (cache.attempted && cache.error && !forceReload) {
        return null;
    }

    cache.inFlight = (async () => {
        try {
            const content = await fetchSnapshot(sług);
            if (!content) {
                cache.error = new Error('Static help content not available');
                cache.attempted = true;
                return null;
            }

            cache.content = content;
            cache.error = null;
            cache.attempted = true;

            console.debug(`[HelpContent] Loaded static content for ${slug}: ${content.meta.totalArticles} articles, ${content.meta.totalCategories} categories`);

            return cache.content;
        } catch (error) {
            cache.error = error instanceof Error ? error : new Error(String(error));
            cache.attempted = true;
            console.warn('[HelpContent] Failed to load static content, will use API fallback', cache.error.message);
            return null;
        } finally {
            cache.inFlight = null;
        }
    })();

    return cache.inFlight;
}

/**
 * Get all categories from static content
 * Provides type-safe access to category list
 */
export function getStaticCategories(content: StaticHelpContent): HelpCategoryInfo[] {
    return content.categories.map((cat) => ({
        category: cat.category,
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        articleCount: content.articles.filter((a) => a.category === cat.category).length,
    }));
}
/**
 * Search articles in static content
 * Simple full-text search across title, subtitle, and body
 */
export function searchStaticArticles(
  content: StaticHelpContent,
  query: string,
  limit = 10,
): Array<{
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  subtitle?: string | null;
}> {
  const searchTerm = query.toLowerCase().trim();
  if (!searchTerm) return [];

  // Build a simple search index
  const results: Array<{
    article: HelpArticle & { wordCount: number; estimatedReadingMinutes: number };
    matchScore: number;
  }> = [];

  for (const article of content.articles) {
    const title = String(article.title ?? '').toLowerCase();
    const subtitle = String(article.subtitle ?? '').toLowerCase();
    const body = String(
      (article as unknown as Record<string, unknown>).content instanceof Object && (article as unknown as Record<string, unknown>).content !== null
        ? ((article as unknown as Record<string, unknown>).content as Record<string, unknown>).body
        : '',
    ).toLowerCase();

    let score = 0;

    // Title match is most important
    if (title.includes(searchTerm)) score += 10;
    // Subtitle match is second
    if (subtitle.includes(searchTerm)) score += 5;
    // Body match is least important
    if (body.includes(searchTerm)) score += 1;

    // Count occurrences in body for relevance
    const bodyMatches = (body.match(new RegExp(searchTerm, 'g')) || []).length;
    score += Math.min(bodyMatches, 5); // Cap at 5 for very long matches

    if (score > 0) {
      results.push({ article, matchScore: score });
    }
  }

  // Sort by match score descending
  results.sort((a, b) => b.matchScore - a.matchScore);

  // Generate excerpts from body content
  return results.slice(0, limit).map(({ article }) => {
    const body = String(
      (article as unknown as Record<string, unknown>).content instanceof Object && (article as unknown as Record<string, unknown>).content !== null
        ? ((article as unknown as Record<string, unknown>).content as Record<string, unknown>).body
        : '',
    );

    // Extract a snippet around the search term
    const lowerBody = body.toLowerCase();
    const index = lowerBody.indexOf(query.toLowerCase());
    const start = Math.max(0, index - 100);
    const end = Math.min(body.length, index + 200);
    let excerpt = body.substring(start, end);
    if (start > 0) excerpt = '...' + excerpt;
    if (end < body.length) excerpt = excerpt + '...';

    return {
      slug: article.slug,
      title: article.title,
      excerpt: excerpt || 'No preview available',
      category: article.category,
      subtitle: article.subtitle ?? null,
    };
  });
}
/**
 * Get articles by category from static content
 */
export function getStaticArticlesByCategory(
  content: StaticHelpContent,
  categoryId: string,
  limit?: number,
): Array<>
  Pick<HelpArticle, 'slug' | 'title' | 'subtitle' | 'category'} & {
    estimatedReadingMinutes: number;
  }
> {
  const items = content.articles
    .filter((a) => a.category === categoryId)
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      subtitle: a.subtitle ?? null,
      category: a.category,
      estimatedReadingMinutes: (a as any).estimatedReadingMinutes || 1,
    }));
  return limit ? items.slice(0, limit) : items;
}

/**
 * Get a single article by slug from static content
 */
export function getStaticArticle(content: StaticHelpContent, slug: string): (HelpArticle & { wordCount: number; estimatedReadingMinutes: number }) | null {
  return content.articles.find((a) => a.slug === slug) || null;
}

/**
 * Get related articles from static content
 */
export function getStaticRelatedArticles(content: StaticHelpContent, relatedSlugs: string[]): Array<Pick<HelpArticle, 'slug' | 'title' | 'subtitle' | 'category'>> {
  const slugSet = new Set(relatedSlugs);
  return content.articles
    .filter((a) => slugSet.has(a.slug))
    .map((a) => ({
      slug: a.slug,
      title: a.title,
      subtitle: a.subtitle ?? null,
      category: a.category,
    }));
}

/**
 * Clear cached content (useful for testing or forced reload)
 */
export function clearStaticHelpCache(): void {
  cache.clear();
}