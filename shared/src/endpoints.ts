/**
 * Single source of truth for local dev endpoints and public URLs.
 *
 * Every hardcoded `http://localhost:…` / `http://127.0.0.1:…` fallback in
 * the API, the client, and the e2e helpers must derive from here (with the
 * documented env vars taking precedence), so adding a loopback alias or
 * changing a dev port is a one-line change instead of a repo-wide hunt.
 *
 * Production deployments MUST set FRONTEND_URL / APP_URL / PORT explicitly;
 * the localhost entries below are emitted for local development only.
 */

export const LOCAL_DEV_CLIENT_ORIGIN = 'http://localhost:3002';
export const LOCAL_DEV_CLIENT_ORIGIN_ALIAS = 'http://127.0.0.1:3002';

/** Loopback origins accepted by the dev API in addition to FRONTEND_URL. */
export const LOCAL_DEV_ORIGINS: readonly string[] = [LOCAL_DEV_CLIENT_ORIGIN, LOCAL_DEV_CLIENT_ORIGIN_ALIAS];

export const LOCAL_DEV_API_PORT = 3001;
export const LOCAL_DEV_API_BASE = `http://localhost:${LOCAL_DEV_API_PORT}/api`;

export const LOCAL_DEV_CLIENT_PORT = 3002;

function readEnv(name: string): string | undefined {
  const value = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

/**
 * Public web origin of the app (used for CORS allow-listing, links in
 * emails, and OAuth/payment redirects). Env wins; local dev default last.
 */
export function defaultAppUrl(): string {
  const fromEnv = readEnv('FRONTEND_URL') ?? readEnv('APP_URL') ?? readEnv('PUBLIC_URL');
  return fromEnv ? stripTrailingSlash(fromEnv) : LOCAL_DEV_CLIENT_ORIGIN;
}

/**
 * Full origin allow-list for API CORS. Prefers the configured app URL;
 * with no env configured, production trusts nothing while development
 * falls back to the loopback dev origins (both localhost spellings).
 */
export function defaultAllowedOrigins(isProduction = readEnv('NODE_ENV') === 'production'): string[] {
  const primary = readEnv('FRONTEND_URL') ?? readEnv('APP_URL') ?? readEnv('PUBLIC_URL');
  if (primary) return [stripTrailingSlash(primary)];
  if (isProduction) return [];
  return [...LOCAL_DEV_ORIGINS];
}

/** Port the local API server listens on. */
export function defaultApiPort(): number {
  const raw = readEnv('PORT');
  const parsed = raw !== undefined ? Number.parseInt(raw, 10) : Number.NaN;
  return Number.isFinite(parsed) ? (parsed as number) : LOCAL_DEV_API_PORT;
}
