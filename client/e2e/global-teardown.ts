/**
 * Playwright global teardown: deletes the shared test user — but only when
 * global setup created it (createdBySetup flag) — so repeated runs don't
 * accumulate throwaway accounts in the dev database. Pre-seeded dedicated
 * accounts are never deleted; only the temp credentials file is removed.
 */
import { existsSync, readFileSync, unlinkSync } from 'node:fs';
import { deleteTestUser } from './helpers/db';
import { sharedAdminAuthFilePath, sharedAuthFilePath } from './helpers/user';

export default async function globalTeardown() {
  try {
    if (!existsSync(sharedAuthFilePath())) return;
    const data = JSON.parse(readFileSync(sharedAuthFilePath(), 'utf8')) as {
      email?: string;
      createdBySetup?: boolean;
    };
    // Only delete users this run created. Pre-seeded dedicated accounts
    // (no createdBySetup flag) are left untouched in the DB; just drop the
    // temp credentials file below.
    if (data?.email && data.createdBySetup) {
      await deleteTestUser(data.email).catch(() => undefined);
    }
  } catch {
    // Best effort: never fail the run on cleanup.
  } finally {
    for (const file of [sharedAuthFilePath(), sharedAdminAuthFilePath()]) {
      try {
        if (existsSync(file)) unlinkSync(file);
      } catch {
        // Already gone.
      }
    }
  }
}
