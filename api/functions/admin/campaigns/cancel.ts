/**
 * Cancel a queued/sending campaign. Pending recipients are marked skipped so
 * the dispatch cron stops picking them up.
 *   POST /api/admin/email-campaigns/:id/cancel
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { logActivity } from '../../../src/activityLog.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const id = req.query.id as string | undefined;
  if (!id || !ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Valid campaign id required' });
  }
  const oid = new ObjectId(id);
  const db = await getDb();
  const campaign = await db.collection('email_campaigns').findOne({ _id: oid });
  if (!campaign) return res.status(404).json({ success: false, error: 'Not found' });
  if (!['queued', 'sending', 'scheduled'].includes(String(campaign.status))) {
    return res.status(409).json({ success: false, error: `Cannot cancel a ${campaign.status} campaign` });
  }

  await db.collection('email_campaign_recipients').updateMany({ campaignId: id, status: 'pending' }, { $set: { status: 'skipped', updatedAt: new Date() } });
  await db.collection('email_campaigns').updateOne({ _id: oid }, { $set: { status: 'cancelled', completedAt: new Date(), updatedAt: new Date() } });

  await logActivity(db, {
    actorId: admin._id,
    actorRole: 'admin',
    action: 'admin.email_campaign_cancelled',
    targetType: 'email_campaign',
    targetId: oid,
    metadata: { name: campaign.name },
  });

  return res.status(200).json({ success: true, data: { cancelled: true } });
}
