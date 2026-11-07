import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Platform liveness endpoint.
 *
 * Returns a minimal `{ ok: true }` payload plus server time so clients and
 * uptime monitors can distinguish "API reachable" from feature-level state
 * (maintenance windows, subscription status, etc.), which live under their
 * own routes (`/api/maintenance/status`, `/api/subscription/status`).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  return res.status(200).json({
    success: true,
    data: {
      ok: true,
      serverTime: new Date().toISOString(),
    },
  });
}
