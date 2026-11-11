import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';
import { getExamDbName, listImplementedExams } from '@simtest/shared';

function loadEnvFile() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const separator = line.indexOf('=');
    if (separator <= 0) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

/**
 * Extract the default database name from a MongoDB connection string, if any.
 */
function databaseNameFromUri(uri) {
  if (!uri) return undefined;
  const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//i, '');
  const slash = afterScheme.indexOf('/');
  if (slash === -1) return undefined;
  const name = afterScheme.slice(slash + 1).split(/[?]/)[0];
  if (!name) return undefined;
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

/**
 * Resolve the core (cross-exam) database name the same way the API does.
 */
function coreDbName(uri) {
  return process.env.MONGODB_CORE_DB ?? process.env.MONGODB_DB ?? process.env.MONGODB_DB_NAME ?? databaseNameFromUri(uri) ?? 'simtest_core';
}

async function setupIndexes() {
  loadEnvFile();

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set (expected in api/.env)');
  }

  const client = new MongoClient(uri);
  console.log('→ Connecting to MongoDB...');
  await client.connect();

  try {
    const db = client.db(coreDbName(uri));
    const examDbNames = listImplementedExams().map((exam) => getExamDbName(exam.slug));
    console.log(`✓ Core database: ${db.databaseName}`);
    console.log(`✓ Exam content DBs (${examDbNames.length}): ${examDbNames.join(', ')}\n`);

    // ┐── users
    console.log("→ Creating indexes on 'users'...");
    const users = db.collection('users');
    await users.createIndex({ email: 1 }, { unique: true, name: 'email_unique' });
    await users.createIndex(
        { verificationTokenExpiry: 1 },
        {
            expireAfterSeconds: 0,
            partialFilterExpression: { isVerified: false },
            name: 'verification_ttl',
        },
    );
    await users.createIndex({ resetToken: 1 }, { sparse: true, name: 'reset_token_sparse' });
    await users.createIndex({ verificationToken: 1 }, { sparse: true, name: 'verification_token_sparse' });
    console.log('√ users indexes created');

    await client.close();
  } catch (err) {
    console.error('Failed to create indexes:', err);
    process.exit(1);
  }
}

setupIndexes().catch((err) => {
    console.error('Failed to create indexes:', err);
    process.exit(1);
});