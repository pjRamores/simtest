/**
 * Direct API helpers for test setup / teardown.
 * Uses Node fetch (available in Playwright's Node context) to hit the
 * local API without going through the browser.
 */

const API = (process.env.API_BASE_URL ?? 'http://localhost:3001/api').replace(/\/$/, '');

/**
 * The API rate limiter ALWAYS increments its buckets — even on requests it
 * rejects with 429 ("repeat offenders get progressively worse retryAfter
 * values until they back off"; see api/src/security/rateLimit.ts). So every
 * retried 429 digs the hole deeper, especially against the hourly buckets
 * (Retry-After up to ~3600s): retrying those burns the whole test timeout
 * and poisons the bucket for the rest of the run.
 *
 * Policy: retry only minute-scale 429s (Retry-After <= 90s, bounded waits);
 * return hourly-scale 429s immediately so setup fails fast with a clear
 * signal instead of cascading. Callers should treat a 429 as "back off and
 * re-run later", never as "retry now".
 */
const MAX_ATTEMPTS = 3;
/** Above this Retry-After we are up against an hour/day bucket: do not retry. */
const RETRYABLE_AFTER_SEC = 90;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestWithRetry(
  input: string,
  init: RequestInit,
  maxAttempts: number = MAX_ATTEMPTS,
): Promise<{ status: number; body: unknown }> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(input, init);
    if (res.status !== 429) {
      const text = await res.text();
      try {
        return { status: res.status, body: JSON.parse(text) };
      } catch {
        return { status: res.status, body: text };
      }
    }
    const retryAfterSec = Number(res.headers.get('retry-after'));
    await res.text().catch(() => undefined);
    const retryable = Number.isFinite(retryAfterSec) && retryAfterSec > 0 && retryAfterSec <= RETRYABLE_AFTER_SEC;
    if (!retryable || attempt >= maxAttempts) {
      if (!retryable) {
        console.log(
          `[e2e] rate limited with Retry-After ${Number.isFinite(retryAfterSec) ? retryAfterSec : 'unknown'}s — ` +
            `hour-scale bucket, NOT retrying (retrying increments the limiter).`,
        );
      }
      return { status: 429, body: { error: 'rate_limited', retryAfter: retryAfterSec } };
    }
    const waitMs = retryAfterSec * 1000;
    console.log(`[e2e] rate limited (attempt ${attempt}/${maxAttempts}); waiting ${Math.round(waitMs / 1000)}s before retry...`);
    await sleep(waitMs);
  }
}

/**
 * Login with extended minute-scale retries for the single setup login.
 * A concurrent load spike (or another suite) can saturate the 5/min login
 * bucket in bursts; those drain within minutes, so riding them out beats
 * failing the whole run. Hour-scale 429s still fail fast. Each attempt is
 * one login POST — negligible against the hourly budget.
 */
export async function loginWithRetry(
  path: string,
  body: unknown,
  maxAttempts = 10,
): Promise<{ status: number; body: unknown }> {
  return requestWithRetry(
    `${API}${path}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
    maxAttempts,
  );
}

export async function apiPost(path: string, body: unknown, token?: string) {
  return requestWithRetry(`${API}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
}

export async function apiGet(path: string, token?: string) {
  return requestWithRetry(`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

/**
 * Returns true if the local API server is reachable. Retries briefly:
 * under parallel load a single 3s probe can time out even when the
 * server is up, and a false negative skips whole spec files.
 */
export async function isApiAvailable(attempts = 4): Promise<boolean> {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${API}/status`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return true;
    } catch {
      // Fall through to retry.
    }
    if (i < attempts - 1) await sleep(2000);
  }
  return false;
}
