/**
 * Authentication helper for scheduled functions.
 *
 * Cron endpoints are not user-facing — they accept the shared secret via the
 * `Authorization: Bearer` header only (Vercel Cron sends this). The secret is
 * never accepted via query string so it is not written to access logs.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';

export function requireCronAuth(req: VercelRequest, res: VercelResponse): boolean {
  const expected = process.env.SCHEDULED_FUNCTIONS_SECRET;
  if (!expected) {
    // In development we allow unauthenticated cron runs to keep DX easy.
    if (process.env.NODE_ENV !== 'production') return true;
    res.status(500).json({ success: false, error: 'Cron secret is not configured.' });
    return false;
  }
  const auth = (req.headers.authorization ?? '')?.toString();
  if (auth.startsWith('Bearer ') && auth.slice(7) === expected) return true;
  res.status(401).json({ success: false, error: 'Unauthorized' });
  return false;
}
