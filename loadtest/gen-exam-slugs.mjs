/* eslint-disable no-console */
/**
 * Generate the pool of exam slugs eligible for load testing.
 *
 * An exam is eligible when its database (`me_<slug>`) has at least one published,
 * non-deleted question assigned to a real (non-default) set - i.e. `/exam/start`
 * will return questions rather than 503. Writes the eligible slugs to
 * loadtest/data/exam-slugs.json for the k6 script to consume when EXAM_SLUG=random.
 *
 * Usage (run from the api folder so .env is picked up):
 *   node ../loadtest/gen-exam-slugs.mjs
 *
 * Required env: MONGODB_URI.
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoClient } from 'mongodb';
import { getExamDbName, listExams } from '@simtest/shared';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT = resolve(__dirname, 'data', 'exam-slugs.json');

function loadEnvFile() {
  // Look for api/.env relative to CWD or this file.
  const candidates = [resolve(process.cwd(), '.env'), resolve(__dirname, '..', 'api', '.env')];
  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    const content = readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const sep = line.indexOf('=');
      if (sep <= 0) continue;
      const key = line.slice(0, sep).trim();
      let value = line.slice(sep + 1).trim();
      if ((value.startsWith('''') && value.endsWith('''')) || (value.startsWith('''') && value.endsWith(''''))) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) process.env[key] = value;
    }
    return;
  }
}

async function main() {
  loadEnvFile();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set (expected in api/.env)');

  const client = new MongoClient(uri);
  console.log('→ Connecting to MongoDB...');
  await client.connect();

  const eligible = [];
  try {
    for (const exam of listExams()) {
      const db = client.db(getExamDbName(exam.slug));
      const count = await db.collection('questions').countDocuments({
        isDeleted: { $ne: true },
        $or: [{ publicationStatus: 'published' }, { publicationStatus: { $exists: false }, isDraft: false }],
        setId: { $exists: true, $nin: [null, ''', 'set-default'] },
      });
      if (count > 0) {
        eligible.push(exam.slug);
        console.log(` ∨ ${exam.slug.padEnd(24)} eligible ({count} published+assigned)`);
      }
    }
    finally {
      await client.close();
    }

    mkdirSync(dirname(OUTPUT), { recursive: true });
    writeFileSync(OUTPUT, JSON.stringify(eligible, null, 2) + '\n');
    console.log(`\n✅ Wrote ${eligible.length} eligible slug(s) to ${OUTPUT}`);
    if (eligible.length === 0) {
      console.warn('△ No eligible exams. Seed questions + activate a set before load testing.');
    }
  }

  main().catch((err) => {
    console.error('× Failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}