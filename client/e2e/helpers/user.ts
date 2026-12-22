import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apiPost } from './api';
import { closeMongo, createVerifiedReviewee, deleteTestUser, forceVerifyUser } from './db';

export interface TestUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  token: string;
}

/**
 * Throws a clear "back off and re-run later" error when setup hits an
 * hour-scale rate-limit bucket. Never retry in this case: the limiter
 * increments on every attempt, including rejected ones.
 */
function assertNotRateLimited(status: number, action: string, email: string): void {
  if (status === 429) {
    throw new Error(
      `E2E setup rate-limited during ${action} for ${email}: auth buckets exhausted. ` +
        `Leave the API quiet until the hourly window drains, then re-run.`,
    );
  }
}

/**
 * Creates a verified test user via the API + direct DB verify,
 * then logs in and returns the JWT token.
 * Call teardown() in afterAll to clean up.
 */
export async function createTestUser(): Promise<TestUser> {
  const suffix = randomUUID().slice(0, 8);
  const email = `pw_e2e_${suffix}@upcat-playwright.test`;
  const password = 'E2eTest1234!';
  const firstName = 'E2E';
  const lastName = `User_${suffix}`;

  const registered = await apiPost('/auth/register', {
    firstName,
    lastName,
    email,
    password,
    confirmPassword: password,
  });
  // A 429 here means an hour-scale bucket is exhausted. The limiter counts
  // even rejected requests, so falling through to more attempts only makes
  // recovery slower: fail fast with a clear "re-run later" signal instead.
  assertNotRateLimited(registered.status, 'register', email);

  // First try login directly. In many local envs email verification is disabled.
  let login = await apiPost('/auth/login', { email, password });
  assertNotRateLimited(login.status, 'login', email);
  let token: string = (login.body as { data?: { token?: string } } | null)?.data?.token ?? '';
  if (token) {
    return { email, password, firstName, lastName, token };
  }

  // If registration did not produce a login-able account (e.g. email
  // sign-up is disabled), create a verified reviewee directly in DB.
  await createVerifiedReviewee({ email, password, firstName, lastName });
  login = await apiPost('/auth/login', { email, password });
  assertNotRateLimited(login.status, 'login', email);
  token = (login.body as { data?: { token?: string } } | null)?.data?.token ?? '';
  if (token) {
    return { email, password, firstName, lastName, token };
  }

  // If login failed due verification, fall back to DB verification helper.
  await forceVerifyUser(email);
  login = await apiPost('/auth/login', { email, password });
  assertNotRateLimited(login.status, 'login', email);
  token = (login.body as { data?: { token?: string } } | null)?.data?.token ?? '';
  if (!token) throw new Error(`Login failed for ${email}: ${JSON.stringify(login.body)}`);

  return { email, password, firstName, lastName, token };
}

export async function teardownTestUser(email: string | undefined) {
  if (!email) return;
  await deleteTestUser(email);
  await closeMongo();
}

/**
 * Path of the shared test-user file written by e2e/global-setup.ts.
 * Kept outside the repo (OS temp dir) so credentials never land in git.
 */
export function sharedAuthFilePath(): string {
  return process.env.E2E_SHARED_AUTH_FILE ?? join(tmpdir(), 'simtest-e2e-shared-user.json');
}

/**
 * Path of the shared ADMIN test-user file (same guarantees as above).
 * Populated when E2E_ADMIN_PASSWORD is set; specs skip otherwise.
 */
export function sharedAdminAuthFilePath(): string {
  return process.env.E2E_SHARED_ADMIN_AUTH_FILE ?? join(tmpdir(), 'simtest-e2e-shared-admin.json');
}

/**
 * Returns the shared test user created once per run by global setup.
 * Falls back to a fresh per-file user when the shared file is absent
 * (e.g. global setup was skipped), preserving standalone-file behavior.
 * Prefer this for specs that only need an authenticated token; keep
 * createTestUser for specs that mutate credentials or need isolation.
 */
/**
 * Returns the shared admin test user when global setup provisioned one,
 * or null when admin specs should skip (no E2E_ADMIN_PASSWORD configured).
 * Never throws and never creates accounts.
 */
export async function getSharedAdminUser(): Promise<TestUser | null> {
  try {
    if (existsSync(sharedAdminAuthFilePath())) {
      const data = JSON.parse(readFileSync(sharedAdminAuthFilePath(), 'utf8')) as Partial<TestUser>;
      if (data.email && data.token && data.password) {
        return data as TestUser;
      }
    }
  } catch {
    // Fall through to null below.
  }
  return null;
}

export async function getSharedTestUser(): Promise<TestUser> {
  try {
    if (existsSync(sharedAuthFilePath())) {
      const data = JSON.parse(readFileSync(sharedAuthFilePath(), 'utf8')) as Partial<TestUser>;
      if (data.email && data.token && data.password && data.firstName && data.lastName) {
        return data as TestUser;
      }
    }
  } catch {
    // Fall through to a fresh user below.
  }
  return createTestUser();
}
