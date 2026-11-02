/* eslint-disable no-console */
/**
 * Seed help center, contextual help, and onboarding content into EVERY exam's
 * own database.
 *
 * This is the same per-exam help seeding the main `seed.js` performs, extracted
 * so you can (re)generate help articles for every exam type WITHOUT touching
 * questions, users, or any other seed data. All writes are idempotent upserts,
 * so re-running only refreshes the default content and never deletes anything.
 *
 * Content is identical across exams by default (with `{{token}}` placeholders
 * auto-branded to each exam at serve time); admins can then customize each
 * exam's copy independently so they diverge over time.
 *
 * Usage:
 *   node scripts/seed-help-per-exam.js
 *   node scripts/seed-help-per-exam.js --exam masci    # a single exam only
 *
 * Required env: MONGODB_URI (read from api/.env when run from the api folder).
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { getExamDbName, listExams } from '@simtest/shared';
import { seedHelpSystem } from './seed-help.js';

// — env loader (no dotenv dep) —————————————————————

function loadEnvFile() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sep = line.indexOf('=');
    if (sep <= 0) continue;
    const key = line.slice(0, sep).trim();
    let value = line.slice(sep + 1).trim();
    if ((value.startsWith('"'') && value.endsWith('"')) || (value.startsWith('"'') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function parseOnlySlug() {
  const args = process.argv.slice(2);
  const idx = args.indexOf('--exam');
  return idx !== -1 ? args[idx + 1] : null;
}

async function main() {
  loadEnvFile();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set (expected in api/.env)');
  }

  const onlySlug = parseOnlySlug();
  const exams = listExams().filter((exam) => !onlySlug || exam.slug === onlySlug);
  if (exams.length === 0) {
    throw new Error(`No exam matched --exam ${onlySlug}`);
  }

  const client = new MongoClient(uri);
  console.log('→ Connecting to MongoDB...');
  await client.connect();

  try {
    const now = new Date();
    console.log(`→ Seeding help content into ${exams.length} exam database(s)...\n`);
    let total = 0;
    for (const exam of exams) {
      const dbName = getExamDbName(exam.slug);
      const result = await seedHelpSystem(client.db(dbName), { now });
      total += result.articles;
      console.log(`√ ${exam.slug.padEnd(22)} ${dbName.padEnd(24)} ` + `articles=${result.articles} flows=${result.onboardingFlows} contextual=${result.contextualHelp}`);
    }
    console.log(`\n✔ Help content seeded across ${exams.length} exam(s) ({total} article upserts each run).`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('✔ Help seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
