/**
 * Playwright global setup: logs in the dedicated dummy reviewer account
 * ONCE per run and shares its token with every spec via a temp file (see
 * `getSharedTestUser`). No registration ever happens here, so the run is
 * immune to the register rate limits (10/hr per IP) no matter how many
 * suites run in parallel.
 *
 * Credentials come from the environment (never hardcode them):
 *   E2E_DUMMY_EMAIL    (default: reviewee1@simtest.com)
 *   E2E_DUMMY_PASSWORD (required)
 *
 * The shared file deliberately omits the `createdBySetup` flag, so global
 * teardown only removes the temp credentials file and NEVER deletes the
 * dedicated account from the DB.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isApiAvailable, loginWithRetry } from './helpers/api';
import { sharedAuthFilePath, type TestUser } from './helpers/user';

const DUMMY_EMAIL = process.env.E2E_DUMMY_EMAIL ?? 'reviewee1@simtest.com';

export default async function globalSetup() {
  if (!(await isApiAvailable())) {
    console.log('[e2e] API unavailable; skipping shared test-user login (backend specs will self-skip).');
    return;
  }
  // Idempotent: a pre-seeded shared file is reused as-is.
  try {
    if (existsSync(sharedAuthFilePath())) {
      const existing = JSON.parse(readFileSync(sharedAuthFilePath(), 'utf8')) as Partial<TestUser>;
      if (existing.email && existing.token) {
        console.log(`[e2e] reusing pre-seeded shared user: ${existing.email}`);
        return;
      }
    }
  } catch {
    // Corrupt file: fall through and log in fresh.
  }
  const password = process.env.E2E_DUMMY_PASSWORD;
  if (!password) {
    throw new Error(
      'E2E_DUMMY_PASSWORD is not set. E2E runs use only the dedicated dummy reviewer account; ' +
        'export E2E_DUMMY_PASSWORD (and optionally E2E_DUMMY_EMAIL) before running.',
    );
  }
  const login = await loginWithRetry('/auth/login', { email: DUMMY_EMAIL, password });
  const token = (login.body as { data?: { token?: string } } | null)?.data?.token;
  if (login.status === 429 || !token) {
    throw new Error(
      `E2E dummy login failed for ${DUMMY_EMAIL} (status ${login.status}): ` +
        'check credentials, lockout state, and the login rate-limit buckets, then re-run.',
    );
  }
  writeFileSync(
    sharedAuthFilePath(),
    JSON.stringify({
      email: DUMMY_EMAIL,
      token,
      firstName: 'E2E',
      lastName: 'Reviewer',
      password,
    }),
    { mode: 0o600 },
  );
  console.log(`[e2e] shared dummy user ready: ${DUMMY_EMAIL}`);
}
