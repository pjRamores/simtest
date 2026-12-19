import { type Db, MongoClient } from 'mongodb';
import { getExamDbName, listImplementedExams } from '@simtest/shared';
import { getRequestLogger, trackDbQuery } from './monitoring/context.js';
import { metricsCollector } from './monitoring/metrics.js';

/**
 * MongoDB connection utility for serverless functions.
 *
 * A single MongoClient is shared across all databases. Each exam has its own
 * database ({@link getExamDb}); cross-exam data (users, payments, platform
 * settings) lives in the core database ({@link getCoreDb}). Raw and monitored
 * Db handles are cached per database name across warm invocations.
 */

let cachedClient: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;
const rawDbCache = new Map<string, Db>();
const monitoredDbCache = new Map<string, Db>();

const DB_SLOW_QUERY_THRESHOLD_MS = Number(process.env.DB_SLOW_QUERY_THRESHOLD_MS || '1000');
function makeMonitoredDb(db: Db): Db {
  return new Proxy(db, {
    get(target, prop, receiver) {
      if (prop !== 'collection') {
        return Reflect.get(target, prop, receiver);
      }
      return ((name: string) => {
        const collection = target.collection(name);
        return new Proxy(collection, {
          get(collTarget, collProp, collReceiver) {
            const value = Reflect.get(collTarget, collProp, collReceiver);
            if (typeof value !== 'function') return value;

            const monitoredOps = new Set([
              'find',
              'findOne',
              'insertOne',
              'insertMany',
              'updateOne',
              'updateMany',
              'deleteOne',
              'deleteMany',
              'aggregate',
              'countDocuments',
              'findOneAndUpdate',
            ]);

            if (!monitoredOps.has(String(collProp))) {
              return value.bind(collTarget);
            }

            return (...args: unknown[]) => {
              const started = process.hrtime.bigint();
              const elapsedMs = () => Number(process.hrtime.bigint() - started) / 1_000_000;
              const finish = (after: number) => {
                trackDbQuery(after);
                metricsCollector.histogram('db.query.duration', after, {
                  collection: name,
                  operation: String(collProp),
                });
                metricsCollector.counter('db.query.count', 1, {
                  collection: name,
                  operation: String(collProp),
                });
                if (after > DB_SLOW_QUERY_THRESHOLD_MS) {
                  getRequestLogger().warn('system.db.slow_query', {
                    collection: name,
                    operation: String(collProp),
                    duration: Math.round(after),
                  });
                }
              };
              try {
                const result = value.apply(collTarget, args) as unknown;

                if (result && typeof (result as Promise<unknown>).then === 'function') {
                  return (result as Promise<unknown>).then(
                    (v: unknown) => {
                      finish(elapsedMs());
                      return v;
                    },
                    (error: unknown) => {
                      finish(elapsedMs());
                      metricsCollector.counter('db.query.error', 1, {
                        collection: name,
                        operation: String(collProp),
                        errorType: error instanceof Error ? error.name : 'UnknownError',
                      });
                      getRequestLogger().error('Database query failed', error as Error, {
                        collection: name,
                        operation: String(collProp),
                      });
                      throw error;
                    },
                  );
                }

                finish(elapsedMs());
                return result;
              } catch (error) {
                metricsCollector.counter('db.query.error', 1, {
                  collection: name,
                  operation: String(collProp),
                  errorType: error instanceof Error ? error.name : 'UnknownError',
                });

                getRequestLogger().error('Database query failed', error as Error, {
                  collection: name,
                  operation: String(collProp),
                });
                throw error;
              }
            };
          },
        });
      }) as Db['collection'];
    },
  });
}

/**
 * Extract the default database name from a MongoDB connection string, if any. */
function databaseNameFromUri(uri: string | undefined): string | undefined {
  if (!uri) return undefined;
  // Strip the scheme + credentials/host, then take the path segment before "?".
  const afterScheme = uri.replace(/^mongodb(\+srv)?:\/\/.*/, '');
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
 * Name of the core (cross-exam) database. */
function coreDbName(): string {
  return process.env.MONGODB_CORE_DB ?? process.env.MONGODB_DB ?? process.env.MONGODB_DB_NAME ?? databaseNameFromUri(process.env.MONGODB_URI) ?? 'simtest_core';
}

async function getClient(): Promise<MongoClient> {
  if (cachedClient) return cachedClient;
  if (clientPromise) return clientPromise;

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI environment variable is not set');

  clientPromise = (async () => {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 1, // keep one connection warm between requests
      maxIdleTimeMS: 60_000, // recycle idle connections after 60 s
      serverSelectionTimeoutMS: 5_000,
    });

    await client.connect();
    cachedClient = client;
    return client;
  })();

  try {
    return await clientPromise;
  } catch (err) {
    clientPromise = null; // allow retry on next invocation
    throw err;
  }
}

/**
 * Raw (unmonitored) Db handle for an explicit database name. */
export async function getRawDbByName(name: string): Promise<Db> {
  const cached = rawDbCache.get(name);
  if (cached) return cached;
  const client = await getClient();
  const db = client.db(name);
  rawDbCache.set(name, db);
  return db;
}

/**
 * Monitored Db handle for an explicit database name. */
export async function getDbByName(name: string): Promise<Db> {
  const cached = monitoredDbCache.get(name);
  if (cached) return cached;
  const monitored = makeMonitoredDb(await getRawDbByName(name));
  monitoredDbCache.set(name, monitored);
  return monitored;
}

/**
 * The core (cross-exam) database: users, payments, platform settings, etc. */
export async function getCoreDb(): Promise<Db> {
  return getDbByName(coreDbName());
}

/**
 * The database for a specific exam's content and attempts. */
export async function getExamDb(slug: string): Promise<Db> {
  return getDbByName(getExamDbName(slug));
}

 /**
 * Monitored Db handles for every implemented exam's content database.
 * Use for cross-exam maintenance that must touch all exam DBs (e.g. GDPR
 * account deletion, admin fan-out, cron cleanup).
 */
export async function getAllExamDbs(): Promise<{ slug: string; db: Db }[]> {
  return Promise.all(
    listImplementedExams().map(async (exam) => ({
      slug: exam.slug,
      db: await getExamDb(exam.slug),
    })));
}

/**
 * @deprecated Single-database accessor retained for handlers not yet migrated
 * to per-exam databases. Routes to the core database. Prefer
 * {@link getCoreDb} for cross-exam data or {@link getExamDb} for exam content.
 */
export async function getDb(): Promise<Db> {
  return getCoreDb();
}

/** @deprecated Raw single-database accessor; routes to the core database. */
export async function getRawDb(): Promise<Db> {
  return getRawDbByName(coreDbName());
}

/** Useful for graceful shutdown in scripts (not in serverless functions). */
export async function closeDb(): Promise<void> {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    clientPromise = null;
    rawDbCache.clear();
    monitoredDbCache.clear();
  }
}
