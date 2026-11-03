/* eslint-disable no-console */
/**
 * Unassign legacy "set-default" questions.
 *
 * Older builds auto-stamped every unassigned question with `setId: "set-default"`.
 * That auto-assignment has been removed; this script clears the leftover value so
 * those questions show as Unassigned and stay out of mock-exam sets until an admin
 * assigns them via the Question Sets page. They remain available to practice.
 *
 * Runs against every exam database (`simtest_<slug>`) in the registry.
 *
 * Usage:
 *   node scripts/unassign-default-set-questions.mjs          # dry run (counts only)
 *   node scripts/unassign-default-set-questions.mjs --apply  # perform the update
 *   node scripts/unassign-default-set-questions.mjs --exam upcat --apply
 *
 * Required env: MONGODB_URI (read from api/.env when run from the api folder).
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { getExamDbName, listExams } from '@simtest/shared';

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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const examIdx = args.indexOf('--exam');
  return {
    apply: args.includes('--apply'),
    onlySlug: examIdx !== -1 ? args[examIdx + 1] : null,
  };
}
async function main() {
  loadEnvFile();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set (expected in api/.env)');
  }

  const { apply, onlySlug } = parseArgs();
  const exams = listExams().filter((exam) => !onlySlug || exam.slug === onlySlug);
  if (exams.length === 0) {
    throw new Error(`No exam matched --exam ${onlySlug}`);
  }

  const client = new MongoClient(uri);
  console.log('	Connecting to MongoDB...');
  await client.connect();

  const filter = { setId: 'set-default' };
  let totalMatched = 0;
  let totalUpdated = 0;

  try {
    console.log(`	${apply ? 'Unassigning' : 'Scanning (dry run)'} \"set-default\" questions across ${exams.length} exam database(s)...\n`);
    for (const exam of exams) {
      const dbName = getExamDbName(exam.slug);
      const questions = client.db(dbName).collection('questions');
      const matched = await questions.countDocuments(filter);
      totalMatched += matched;

      let updated = 0;
      if (apply && matched > 0) {
        const result = await questions.updateMany(filter, {
          $set: { setId: null, updatedAt: new Date() },
        });
        updated = result.modifiedCount ?? 0;
        totalUpdated += updated;
      }

      if (matched > 0) {
        console.log(`  ${apply ? '✓' : '•'} ${exam.slug.padEnd(22)} ${dbName.padEnd(24)}  ` + `matched=${matched}${apply ? `  updated=${updated}` : ''}`);
      }
    }

    if (totalMatched === 0) {
      console.log('  (no questions tagged "set-default" found)');
    }

    console.log(`\n${apply ? '☑ Done.' : 'ⓘ  Dry run.'} matched=${totalMatched}` + `${apply ? ` updated=${totalUpdated}` : ' - re-run with --apply to perform the update.'}`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error('✗ Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
