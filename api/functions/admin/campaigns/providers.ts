/**
 * Report which email providers have their credentials configured, plus the
 * currently-selected provider/from identity.
 * GET /api/admin/email-campaigns/providers
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { listSenderStatus, resolveEmailConfig } from '../../../src/emailProviders/index.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const db = await getDb();
  const config = await resolveEmailConfig(db);
  return res.status(200).json({
    success: true,
    data: { providers: listSenderStatus(), config },
  });
}
