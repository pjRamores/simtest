import { MongoClient, ObjectId } from 'mongodb';
import * as bcrypt from '@node-rs/bcrypt';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function parseDotEnvFile(filePath: string): Record<string, string> {
  if (!existsSync(filePath)) return {};
  const out: Record<string, string> = {};
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const value = line
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
    out[key] = value;
  }
  return out;
}

const ROOT = process.cwd();
const apiEnv = {
  ...parseDotEnvFile(join(ROOT, 'api', '.env')),
  ...parseDotEnvFile(join(ROOT, '..', 'api', '.env')),
};
const MONGODB_URI = process.env.MONGODB_URI ?? apiEnv.MONGODB_URI;
function databaseNameFromUri(uri: string | undefined): string | undefined {
  if (!uri) return undefined;
  const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\//, '');
  const slash = afterScheme.indexOf('/');
  if (slash === -1) return undefined;
  const name = afterScheme.slice(slash + 1).split(/[?]/)[0];
  return name || undefined;
}
const MONGODB_DB =
  process.env.MONGODB_CORE_DB ??
  process.env.MONGODB_DB_NAME ??
  process.env.MONGODB_DB ??
  apiEnv.MONGODB_CORE_DB ??
  apiEnv.MONGODB_DB_NAME ??
  apiEnv.MONGODB_DB ??
  databaseNameFromUri(MONGODB_URI) ??
  'simtest_core';

let _client: MongoClient | null = null;

async function getDb() {
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI for E2E DB helper (env and api/.env were both empty).');
  }
  if (!_client) {
    _client = new MongoClient(MONGODB_URI);
    await _client.connect();
  }
  return _client.db(MONGODB_DB);
}

/** Exam-scoped DB (study plans live per exam, not in core). */
async function getExamDb() {
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI for E2E DB helper (env and api/.env were both empty).');
  }
  if (!_client) {
    _client = new MongoClient(MONGODB_URI);
    await _client.connect();
  }
  const slug = process.env.E2E_EXAM_SLUG ?? 'upcat';
  const name = process.env.MONGODB_EXAM_DB ?? `simtest_${slug}`;
  return _client.db(name);
}

export async function forceVerifyUser(email: string) {
  const db = await getDb();
  await db.collection('users').updateOne(
    { email: email.toLowerCase() },
    {
      $set: { isVerified: true, verifiedAt: new Date() },
      $unset: { verificationToken: '', verificationTokenExpiry: '' },
    },
  );
}

export async function createVerifiedReviewee(params: { email: string; password: string; firstName: string; lastName: string }) {
  const db = await getDb();
  const email = params.email.toLowerCase();
  const existing = await db.collection('users').findOne({ email });
  if (existing) return;

  const passwordHash = await bcrypt.hash(params.password, 12);
  const now = new Date();
  await db.collection('users').insertOne({
    firstName: params.firstName,
    lastName: params.lastName,
    email,
    passwordHash,
    auth: { hasPassword: true, passwordHash, tokenInvalidatedAt: null },
    role: 'reviewee',
    premium: false,
    isActive: true,
    isVerified: true,
    loginCount: 0,
    lastLoginAt: null,
    deactivatedAt: null,
    deactivatedBy: null,
    notes: null,
    security: {
      loginAttempts: { count: 0, lastAttemptAt: null, lockedUntil: null },
    },
    createdAt: now,
    updatedAt: now,
  });
}

/**
 * Reset feature-quota usage for a dedicated test account (mock exams,
 * practice tests, etc. all count usage under `subscription.usage`).
 * Restores the account to fresh-quota state without deleting anything.
 */
export async function resetFeatureUsage(email: string) {
  const db = await getDb();
  await db
    .collection('users')
    .updateOne({ email: email.toLowerCase() }, { $unset: { 'subscription.usage': '' } });
}

/**
 * Abandon any active/paused study plan for a dedicated test account so a
 * new plan can always be generated (maxActive gate). Scoped to the e2e
 * exam database.
 */
export async function abandonActiveStudyPlans(email: string) {
  const coreDb = await getDb();
  const user = await coreDb.collection('users').findOne({ email: email.toLowerCase() });
  if (!user) return;
  const examDb = await getExamDb();
  await examDb.collection('study_plans').updateMany(
    { userId: user._id, status: { $in: ['active', 'paused'] } },
    { $set: { status: 'abandoned', abandonedAt: new Date(), updatedAt: new Date() } },
  );
}

export async function deleteTestUser(email: string) {
  const db = await getDb();
  const user = await db.collection('users').findOne({ email: email.toLowerCase() });
  if (!user) return;
  const uid = user._id as ObjectId;
  await Promise.all([
    db.collection('exam_sessions').deleteMany({ userId: uid }),
    db.collection('activity_log').deleteMany({ actorId: uid }),
    db.collection('data_requests').deleteMany({ userId: uid }),
    db.collection('support_tickets').deleteMany({ userId: uid }),
    db.collection('users').deleteOne({ _id: uid }),
  ]);
}

export async function closeMongo() {
  if (_client) {
    await _client.close();
    _client = null;
  }
}
