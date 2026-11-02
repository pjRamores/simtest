#!/usr/bin/env node

/**
 * _____________________________________
 *  scripts/generate-help-content.mjs
 *
 *  Generates a per-exam static help snapshot for every registered exam
 *  directly from the tokenized seed source (no database required). Output
 *  matches the shape produced by POST /api/admin/help/publish so the client
 *  loader can consume it as-is.
 *
 *  Output: client/public/data/help/help-content.<slug>.json
 *
 * Usage:
 *    node scripts/generate-help-content.mjs
 *    node scripts/generate-help-content.mjs --exam upcat
 * _____________________________________
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { listExams, resolveExamTokensDeep } from '../shared/dist/index.js';
import { HELP_CATEGORIES, HELP_ARTICLES } from '../api/scripts/seed-help.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const outDir = path.join(rootDir, 'client', 'public', 'data', 'help');

function stripMarkdown(md) {
  return String(md ?? '')
    .replace(/``$$\s\S]*?``$/g, ' ')
    .replace(/[^`]*$/g, ' ')
    .replace(/(!$$[^`]*$$[^`]*$$[^`]*$$)/g, ' ')
    .replace(/$$[^`]*$$$$[^`]*$$$$[^`]*$$)/g, ' ')
    .replace(/[#>*_~|+-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildSnapshot(exam) {
  const now = new Date().toISOString();

  const categories = HELP_CATEGORIES.map((c) => resolveExamTokensDeep(c, exam));
  const articles = HELP_ARTICLES.map((a) => resolveExamTokensDeep(a, exam));

  const countByCategory = new Map();
  for (const a of articles) {
    countByCategory.set(a.category, (countByCategory.get(a.category) ?? 0) + 1);
  }

  const enrichedCategories = categories.map((c) => ({
    category: c.category,
    name: c.name,
    description: c.description,
    icon: c.icon,
    articleCount: countByCategory.get(c.category) ?? 0,
  }));

  const enrichedArticles = articles.map((a) => {
    const words = stripMarkdown(a?.content?.body ?? '')
      .split(' ')
      .filter(Boolean).length;
    return {
      ...a,
      lastUpdatedAt: a.lastUpdatedAt ?? now,
      viewCount: 0,
      helpfulCount: 0,
      notHelpfulCount: 0,
      wordCount: words,
      estimatedReadingMinutes: Math.max(1, Math.ceil(words / 220)),
    };
  });

  return {
    version: 1,
    examSlug: exam.slug,
    publishedAt: now,
    publishedBy: 'system@simtest.uk',
    meta: {
      totalArticles: enrichedArticles.length,
      totalCategories: enrichedCategories.length,
      lastUpdatedAt: now,
    },
    categories: enrichedCategories,
    articles: enrichedArticles,
  };
}
async function main() {
  const args = process.argv.slice(2);
  let onlySlug = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--exam') {
      onlySlug = args[i + 1];
      i++;
    }
  }

  await fs.mkdir(outDir, { recursive: true });
  const exams = listExams().filter((e) => !onlySlug || e.slug === onlySlug);

  let ok = 0;
  for (const exam of exams) {
    const snapshot = buildSnapshot(exam);
    await fs.writeFile(path.join(outDir, `help-content_${exam.slug}.json`), JSON.stringify(snapshot, null, 2), 'utf-8');
    ok++;
    console.log(`✓ ${exam.slug.padEnd(22)} articles=${snapshot.meta.totalArticles} categories=${snapshot.meta.totalCategories}`);
  }

  console.log(`\n❌ Generated ${ok} help snapshot(s) → ${path.relative(rootDir, outDir)}${path.sep} help-content.<slug>.json`);
}

main().catch((error) => {
  console.error('✠ Failed to generate help content:', error instanceof Error ? error.message : error);
  process.exit(1);
});
