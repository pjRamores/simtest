/**
 * Playwright global setup: creates ONE verified test user for the whole run
 * and shares its credentials with every spec via a temp file (see
 * `getSharedTestUser`). This keeps the run far under the auth rate limits
 * (register ~10/hr, login ~20/hr per IP) that per-file users would blow.
 *
 * Specs that mutate credentials or need isolation (02-auth, 16-auth-advanced)
 * intentionally keep their own createTestUser() calls.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isApiAvailable } from './helpers/api';
import { createTestUser, sharedAuthFilePath, type TestUser } from './helpers/user';

export default async function globalSetup() {
  if (!(await isApiAvailable())) {
    console.log('[e2e] API unavailable; skipping shared test-user creation (backend specs will self-skip).');
    return;
  }
  // Idempotent: a pre-seeded shared file (e.g. a real login token written
  // for a dedicated test account) is reused as-is and, lacking the
  // createdBySetup flag, is never deleted from the DB by global teardown.
  try {
    if (existsSync(sharedAuthFilePath())) {
      const existing = JSON.parse(readFileSync(sharedAuthFilePath(), 'utf8')) as Partial<TestUser>;
      if (existing.email && existing.token) {
        console.log(`[e2e] reusing pre-seeded shared user: ${existing.email}`);
        return;
      }
    }
  } catch {
    // Corrupt file: fall through and create a fresh user.
  }
  const user = await createTestUser();
  writeFileSync(
    sharedAuthFilePath(),
    JSON.stringify({
      email: user.email,
      token: user.token,
      firstName: user.firstName,
      lastName: user.lastName,
      password: user.password,
      // Marks setup-created users so global teardown knows it may delete
      // them. Pre-seeded files (dedicated test accounts) omit this flag and
      // are never deleted from the DB.
      createdBySetup: true,
    }),
    { mode: 0o600 },
  );
  console.log(`[e2e] shared test user ready: ${user.email}`);
}
