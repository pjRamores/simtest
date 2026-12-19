/**
 * Fail-closed secret helpers.
 *
 * In production a missing secret throws at import/first-use time so the
 * function crashes instead of signing tokens with a guessable dev value.
 * Outside production we return the historic dev fallback (with a one-time
 * warning) to keep local DX and tests working.
 */

const warned = new Set<string>();

function warnOnce(name: string, message: string): void {
  if (warned.has(name)) return;
  warned.add(name);
  // eslint-disable-next-line no-console
  console.warn(message);
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getEnvSecret(name: string, devFallback: string): string {
  const raw = process.env[name];
  if (raw && raw.trim()) return raw;
  if (isProduction()) {
    throw new Error(`${name} is not configured`);
  }
  warnOnce(name, `[security] ${name} missing; using dev fallback. Set ${name} in production.`);
  return devFallback;
}

/** JWT signing secret shared by auth, sessions, and captcha tokens. */
export function getJwtSecret(): string {
  return getEnvSecret('JWT_SECRET', 'dev-secret');
}

/** HMAC secret for the simple math CAPTCHA (CAPTCHA_SECRET preferred, JWT fallback). */
export function getCaptchaSecret(): string {
  const raw = process.env.CAPTCHA_SECRET || process.env.JWT_SECRET;
  if (raw && raw.trim()) return raw;
  if (isProduction()) {
    throw new Error('CAPTCHA_SECRET is not configured');
  }
  warnOnce('CAPTCHA_SECRET', '[security] CAPTCHA_SECRET missing; using dev fallback. Set CAPTCHA_SECRET in production.');
  return 'captcha-dev-secret';
}
