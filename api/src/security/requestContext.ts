/**
 * Phase 15 — Security request context helpers.
 *
 * Pure functions used by middleware to extract a stable request identity:
 *   • clientIp - trusted IP based on edge headers + socket fallback
 *   • requestId - UUID v4 for tracing/correlation
 *   • endpointKey - "METHOD /path" string used as rate-limit config key
 */
import { randomUUID } from 'node:crypto';
import type { VercelRequest } from '@vercel/node';

/**
 * Declared edge-proxy IPs. When set (comma-separated), proxy headers are only
 * believed if the TCP peer is one of these IPs; otherwise the socket address
 * is used. When unset, headers are trusted as before (spoofable) — set this
 * in production to close X-Forwarded-For spoofing of rate limits/whitelists.
 */
function trustedProxyIps(): Set<string> | null {
  const list = (process.env.TRUSTED_PROXY_IPS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return list.length > 0 ? new Set(list) : null;
}

/** Best-effort client IP extraction (Vercel + Cloudflare aware). */
export function extractClientIp(req: VercelRequest): string {
  const socketIp = typeof req.socket?.remoteAddress === 'string' ? req.socket.remoteAddress : null;
  const trusted = trustedProxyIps();
  if (trusted && (!socketIp || !trusted.has(socketIp))) {
    return socketIp && isValidIp(socketIp) ? socketIp : '0.0.0.0';
  }
  const h = req.headers;
  const pick = (v: string | string[] | undefined): string | null => {
    if (!v) return null;
    const raw = Array.isArray(v) ? v[0] : v;
    if (!raw) return null;
    const first = raw.split(',')[0].trim();
    return first && isValidIp(first) ? first : null;
  };
  return pick(h['cf-connecting-ip']) ?? pick(h['x-real-ip']) ?? pick(h['x-forwarded-for']) ?? pick(h['true-client-ip']) ?? pick(req.socket?.remoteAddress) ?? '0.0.0.0';
}

/** Loose IPv4/IPv6 validator - rejects header-injection garbage. */
export function isValidIp(value: string): boolean {
  if (!value || value.length > 45) return false;
  // IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) {
    return value.split('.').every((n) => {
      const x = Number(n);
      return Number.isInteger(x) && x >= 0 && x <= 255;
    });
  }
  // IPv6 - accept anything with at least one colon and only hex digits/colons/
  return /^[0-9a-fA-F:.]+$/.test(value) && value.includes(':');
}

export function newRequestId(): string {
  return randomUUID();
}

/** Build the endpoint key used by `security_config.rateLimits.endpoints`. */
export function endpointKey(method: string, url: string): string {
  // Strip query string and trailing slash.
  const path = (url.split('?')[0] || '/').replace(/\/$/, '') || '/';
  return `${method.toUpperCase()} ${path}`;
}

/** Find the longest matching configured key for an endpoint (prefix match). */
export function matchEndpointKey(key: string, configured: Readonly<Record<string, unknown>>): string | null {
  if (key in configured) return key;
  // Try progressively-shorter prefixes ("POST /api/exam/abc/answer" -> "POST /api/exam/answer" already covered;
  // fall back to "POST /api/exam" if no exact match).
  const [method, path] = key.split(' ');
  if (!method || !path) return null;
  const segments = path.split('/').filter(Boolean);
  for (let i = segments.length; i > 0; i--) {
    const prefix = `/${segments.slice(0, i).join('/')}`;
    const candidate = `${method} ${prefix}`;
    if (candidate in configured) return candidate;
  }
  return null;
}

/** True for requests we never want to throttle or log. */
export function isHealthEndpoint(url: string): boolean {
  return /^\/?(api\/)?(health|status|ping)(\?|$)/i.test(url);
}
