/**
 * Send a one-off test copy of a campaign to a specified email address.
 *    POST /api/admin/email-campaigns/:id/test-send { email }
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { randomBytes } from 'node:crypto';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { getSender, resolveEmailConfig, identityFrom } from '../../../src/emailProviders/index.js';
import { buildUnsubscribeUrl, renderCampaignHtml } from '../../../src/emailCampaignRender.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

  const email = String((req.body ?? {}).email ?? '')
    .trim()
    .toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ success: false, error: 'A valid test email is required' });
  }

  const db = await getDb();
  const campaign = await db.collection('email_campaigns').findOne({ _id: new ObjectId(id) });
  if (!campaign) return res.status(404).json({ success: false, error: 'Not found' });

  const config = await resolveEmailConfig(db);
  const sender = getSender(campaign.provider);
  if (!sender.isConfigured()) {
    return res.status(400).json({
      success: false,
      error: `Provider "${campaign.provider}" is not configured. Set its credentials first.`,
    });
  }

  const unsubscribeUrl = buildUnsubscribeUrl(`test-${randomBytes(8).toString('hex')}`);
  const html = renderCampaignHtml(campaign.content.body, campaign.content.format, {
    firstName: admin.firstName ?? null,
    email,
    unsubscribeUrl,
    preheader: campaign.preheader ?? null,
  });

  const result = await sender.send(
    {
      to: email,
      subject: `<[TEST] ${campaign.subject}`,
      html,
      replyTo: campaign.replyTo ?? undefined,
      headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
    },
    identityFrom({ ...config, fromName: campaign.fromName || config.fromName }),
  );

  if (!result.ok) return res.status(502).json({ success: false, error: result.error });
  return res.status(200).json({ success: true, data: { sent: true } });
}
