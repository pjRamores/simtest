/**
 * Email campaigns - admin CRUD.
 * GET    /api/admin/email-campaigns            → list
 * POST   /api/admin/email-campaigns            → create (draft)
 * GET    /api/admin/email-campaigns/:id        → detail (+ recipient counts)
 * PUT    /api/admin/email-campaigns/:id        → update (draft/scheduled only)
 * DELETE /api/admin/email-campaigns/:id       → delete (not while sending)
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { logActivity } from '../../../src/activityLog.js';
import { parseCampaignBody, campaignToDto } from '../../../src/emailCampaigns.js';

const EDITABLE_STATUSES = new Set(['draft', 'scheduled', 'failed', 'cancelled']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const db = await getDb();
  const col = db.collection('email_campaigns');
  const id = req.query.id as string | undefined;

  if (req.method === 'GET' && !id) {
    const items = await col.find({}, sort({ createdAt: -1 }).toArray());
    return res.status(200).json({ success: true, data: items.map(campaignToDto) });
  }

  if (req.method === 'POST' && !id) {
    const parsed = parseCampaignBody(req.body ?? {});
    if (!parsed.ok) return res.status(400).json({ success: false, error: parsed.error });
    const now = new Date();
    const doc = {
      ...parsed.value,
      status: parsed.value.scheduledAt ? 'scheduled' : 'draft',
      stats: { total: 0, sent: 0, failed: 0, skipped: 0 },
      createdBy: admin._id,
      createdAt: now,
      updatedAt: now,
      startedAt: null,
      completedAt: null,
    };
    const result = await col.insertOne(doc);
    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'admin.email_campaign_created',
      targetType: 'email_campaign',
      targetId: result.insertedId,
      metadata: { name: parsed.value.name },
    });
    return res.status(201).json({
      success: true,
      data: campaignToDto({ _id: result.insertedId, ...doc }),
    });
  }

  if (!id || !ObjectId.isValid(id)) {
    res.setHeader('Allow', 'GET,POST,PUT,DELETE');
    return res.status(400).json({ success: false, error: 'Valid campaign id required' });
  }
  const oid = new ObjectId(id);

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: oid });
    if (!doc) return res.status(404).json({ success: false, error: 'Not found' });
    return res.status(200).json({ success: true, data: campaignToDto(doc) });
  }

  if (req.method === 'PUT') {
    const existing = await col.findOne({ _id: oid });
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    if (!EDITABLE_STATUSES.has(String(existing.status))) {
      return res.status(409).json({ success: false, error: 'Campaign can no longer be edited' });
    }
    const parsed = parseCampaignBody(req.body ?? {});
    if (!parsed.ok) return res.status(400).json({ success: false, error: parsed.error });
    await col.updateOne(
      { _id: oid },
      {
        $set: {
          ...parsed.value,
          status: parsed.value.scheduledAt ? 'scheduled' : 'draft',
          updatedAt: new Date(),
        },
      },
    );
    const updated = await col.findOne({ _id: oid });
    return res.status(200).json({ success: true, data: campaignToDto(updated!) });
  }

  if (req.method === 'DELETE') {
    const existing = await col.findOne({ _id: oid });
    if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
    if (existing.status === 'sending') {
      return res.status(409).json({ success: false, error: 'Cannot delete a sending campaign' });
    }
    await col.deleteOne({ _id: oid });
    await db.collection('email_campaign_recipients').deleteMany({ campaignId: id });
    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'admin.email_campaign_deleted',
      targetType: 'email_campaign',
      targetId: oid,
      metadata: { name: existing.name },
    });
    return res.status(200).json({ success: true, data: { deleted: true } });
  }

  res.setHeader('Allow', 'GET,POST,PUT,DELETE');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
