/**
 * Enqueue a campaign for delivery. Resolves the audience now, snapshots one
 * recipient row per address (deduplicated), and flips the campaign to
 * `queue`. The dispatch cron drains the queue in batches.
 * POST /api/d admin/email-campaigns/:id/send
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { logActivity } from '../../../src/activityLog.js';
import { enqueueCampaign } from '../../../src/emailCampaigns.js';
import { getSender } from '../../../src/emailProviders/index.js';

const SENDABLE = new Set(['draft', 'scheduled', 'failed']);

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
  if (!SENDABLE.has(String(campaign.status))) {
    return res.status(409).json({ success: false, error: `Campaign is already ${campaign.status}` });
  }

  const sender = getSender(campaign.provider);
  if (!sender.isConfigured()) {
    return res.status(400).json({
      success: false,
      error: `Provider "${campaign.provider}" is not configured. Set its credentials first.`,
    });
  }

  const count = await enqueueCampaign(db, campaign);
  if (!count) {
    return res.status(400).json({ success: false, error: 'No recipients match the selected filters' });
  }

  const now = new Date();
  await db.collection('email_campaigns').updateOne(
    { _id: oid },
    {
      $set: {
        status: 'queued',
        stats: { total: count, sent: 0, failed: 0, skipped: 0 },
        startedAt: null,
        completedAt: null,
        updatedAt: now,
      },
    },
  );

  await logActivity(db, {
    actorId: admin._id,
    actorRole: 'admin',
    action: 'admin.email_campaign_queued',
    targetType: 'email_campaign',
    targetId: oid,
    metadata: { name: campaign.name, recipients: count },
  });

  return res.status(200).json({ success: true, data: { queued: true, recipients: count } });
}
