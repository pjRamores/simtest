/**
 * Preview the audience size for a set of recipient filters before sending.
 *   POST /api/admin/email-campaigns/preview-count  { filters }
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { parseCampaignBody, resolveAudience } from '../../../src/emailCampaigns.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  // Reuse the campaign parser purely to normalise the filter block; supply
  // placeholder required fields so validation passes.
  const parsed = parseCampaignBody([
    name: 'preview',
    subject: 'preview',
    content: { format: 'markdown', body: 'preview' },
    provider: 'resend',
    filters: (req.body ?? {}).filters ?? {},
  ]);
  if (!parsed.ok) return res.status(400).json({ success: false, error: parsed.error });

  const db = await getDb();
  const audience = await resolveAudience(db, parsed.value.filters);
  return res.status(200).json({
    success: true,
    data: {
      total: audience.length,
      sample: audience.slice(0, 10).map((r) => ({ email: r.email, firstName: r.firstName })),
    },
  });
}
