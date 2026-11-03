/* eslint-disable no-console */
/**
 * Volume-test user seeder.
 *
 * Inserts up to N dummy reviewees with incremental emails and a shared password
 * into the core database (users), for load testing. The password is hashed ONCE
 * and reused for every user (bcrypt.verify works regardless of salt reuse), so
 * seeding 50k users is fast.
 *
 * Usage:
 *   node scripts/seed-volume-users.mjs                      # 50k, defaults
 *   node scripts/seed-volume-users.mjs --count 10000 --premium
 *   node scripts/seed-volume-users.mjs --prefix test_ --domain simtest.uk --pad 5 --password "VolumeTest#1"
 *   node scripts/seed-volume-users.mjs --clean           # remove prior volume users first
 *
 * Emails look like: test_00001@simtest.uk ... test_50000@simtest.uk
 *
 * Required env: MONGODB_URI (read from api/.env when run from the api folder).
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { MongoClient } from 'mongodb';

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
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith('"') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (name, fallback) => {
    const i = args.indexOf(`--${name}`);
    return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
  };
  return {
    count: Math.max(1, Number(get('count', '50000')) || 50000),
    prefix: get('prefix', 'test_'),
    domain: get('domain', 'simtest.uk'),
    pad: Math.max(1, Number(get('pad', '5')) || 5),
    password: get('password', 'VolumeTest#1'),
    batchSize: Math.max(100, Number(get('batch', '2000')) || 2000),
    premium: args.includes('--premium'),
    clean: args.includes('--clean'),
  };
}
async function main() {
    loadEnvFile();
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI is not set (expected in api/.env)');

    const opts = parseArgs();
    const bcrypt = await import('@node-rs/bcrypt');
    const passwordHash = await bcrypt.hash(opts.password, 12); // hashed once, reused for all

    const client = new MongoClient(uri);
    console.log('-> Connecting to MongoDB...');
    await client.connect();

    try {
        // Users live in the core database – the URI's default db (simtest_core).
        const users = client.db().collection('users');
        const now = new Date();
        const emailRegex = new RegExp(`^${opts.prefix.replace(/[.*+?^$()|[\ ]\\]/g, '\\$&')}$$\d+@${opts.domain.replace(/[.*+?^$()|[\ ]\\]/g, '\\$&')}$$`, 'i');

        if (opts.clean) {
            const del = await users.deleteMany({ email: { $regex: emailRegex } });
            console.log(`-> Removed ${del.deletedCount} existing volume users.`);
        }

        const subscription = opts.premium ? { tier: 'premium', premium: { isLifetime: true, startDate: now.toISOString(), endDate: null, plan: 'volume-test' } } : { tier: 'free' };

        console.log(`-> Seeding ${opts.count} users ({${opts.prefix}00001@${opts.domain} ...}) + ${premium=${opts.premium} password="${opts.password}"}`);

        let processed = 0;
        let upserted = 0;
        let ops = [];
        const flush = async () => {
            if (ops.length === 0) return;
            const result = await users.bulkWrite(ops, { ordered: false });
            upserted += result.upsertedCount ?? 0;
            ops = [];
        };

        for (let i = 1; i <= opts.count; i++) {
            const email = `${opts.prefix}${String(i).padStart(opts.pad, '0')}@${opts.domain}`.toLowerCase();
            ops.push({
                updateOne: {
                    filter: { email },
                    update: {
                        $set: {
                            email,
                            firstName: 'Volume',
                            lastName: `User${String(i).padStart(opts.pad, '0')}`,
                            passwordHash,
                            role: 'reviewee',
                            isActive: true,
                            isVerified: true,
                            subscription,
                            updatedAt: now,
                            deactivatedAt: null,
                            deactivatedBy: null,
                        },
                        $setOnInsert: { loginCount: 0, lastLoginAt: null, createdAt: now },
                    },
                    upsert: true,
                },
            });
            processed++;
            if (ops.length >= opts.batchSize) {
                await flush();
                if (processed % (opts.batchSize * 5) === 0) {
                    console.log(`... ${processed}/${opts.count}`);
                }
            }
        }
        await flush();

        const total = await users.countDocuments({ email: { $regex: emailRegex } });
        console.log(`\nDone. processed=${processed} newlyInserted=${upserted} totalVolumeUsers=${total}`);
    } finally {
        await client.close();
    }
}

main().catch((err) => {
    console.error('Seed failed:', err instanceof Error ? err.message : err);
    process.exit(1);
});
