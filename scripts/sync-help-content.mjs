/* 
 * _
 * scripts/sync-help-content.mjs
 *
 * Download published help content from the admin API and save it
 * as a static asset. This is called during the build process to
 * generate a snapshot of help content that is bundled with the app.
 *
 * Usage:
 *   node scripts/sync-help-content.mjs
 *   node scripts/sync-help-content.mjs --server http://localhost:3001
 *
 * Environment variables:
 *   ADMIN_API_URL    API endpoint for content export (default: http://localhost:3001/api)
 *   ADMIN_TOKEN      Bearer token for authentication (required for local)
 *
 * _
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { listExams } from '../shared/dist/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '../');
const helpDir = path.join(rootDir, 'client', 'public', 'data', 'help');

async function publishExam(apiUrl, adminToken, slug) {
  const response = await fetch(`${apiUrl}/admin/help/publish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Exam-Slug': slug,
      ...(adminToken && { Authorization: `Bearer ${adminToken}` }),
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed for ${slug}: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();
  if (!result.success || !result.data?.payload) {
    throw new Error(`Invalid response from publish endpoint for ${slug}`);
  }

  return result.data;
}

async function syncHelpContent() {
  // Parse command line arguments
  const args = process.argv.slice(2);
  let apiUrl = process.env.ADMIN_API_URL || 'http://localhost:3001/api';
  let adminToken = process.env.ADMIN_TOKEN;
  let onlySlug = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--server') {
      apiUrl = args[i + 1] || apiUrl;
      i++;
    } else if (args[i] === '--token') {
      adminToken = args[i + 1];
      i++;
    } else if (args[i] === '--exam') {
      onlySlug = args[i + 1];
      i++;
    }
  }

  console.log(`Syncing per-exam help content from: ${apiUrl}`);

  // Ensure the help output directory exists
  await fs.mkdir(helpDir, { recursive: true });

  const exams = listExams().filter((exam) => !onlySlug || exam.slug === onlySlug);
  let ok = 0;
  let failed = 0;

  for (const exam of exams) {
    try {
      const data = await publishExam(apiUrl, adminToken, exam.slug);
      const payload = data.payload;

      const outputFile = path.join(helpDir, `help-content.${exam.slug}.json`);
      await fs.writeFile(outputFile, JSON.stringify(payload, null, 2), 'utf-8');

      ok++;
      console.log(
        `√ ${exam.slug.padEnd(22)} articles=${payload.meta.totalArticles} + ` +
        `categories=${payload.meta.totalCategories} (${(data.contentSize / 1024).toFixed(1)} KB)`,
      );
    } catch (error) {
      failed++;
      console.warn(`\n${exam.slug.padEnd(22)} ${error instanceof Error ? error.message : error}`);
    }
  }

  console.log(`\nSynced ${ok} exam snapshot(s)${failed ? `, ${failed} failed` : ''}.`);
  console.log(`    Output: ${path.relative(rootDir, helpDir)}${path.sep}help-content.<slug>.json`);
  if (failed && ok === 0) {
    process.exit(1);
  }
}
syncHelpContent().catch((error) => {
  console.error(`X Failed to sync help content:`, error instanceof Error ? error.message : error);
  console.error(`\n❤ Troubleshooting:`);
  console.error(`    • Is the API server running? (expected at http://localhost:3001/api)`);
  console.error(`    • Are you logged in as an admin?`);
  console.error(`    • Use --server to specify a different API URL, --token for a Bearer token`);
  console.error(`    • Use --exam <slug> to publish a single exam`);
  process.exit(1);
});
