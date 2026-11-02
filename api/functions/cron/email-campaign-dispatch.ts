/**
 * Email campaign dispatch worker (scheduled).
 *
 * Drains pending recipients for queued/sending campaigns in bounded batches so
 * it stays well within serverless execution limits and is safely resumable.
 * Promotes due `scheduled` campaigns, re-checks consent + suppression at send
 * time, renders per-recipient HTML with an unsubscribe link, and updates
 * per-campaign counters. When a campaign has no pending recipients left it is
 * finalized (`sent`, or `failed` if every recipient failed).
 * GET/POST /api/cron/email-campaign-dispatch
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { CAMPAIGN_DISPATCH_BATCH } from '@simtest/shared';
import { requireCronAuth } from '../../src/cronAuth.js';
import { getDb } from '../../src/db.js';
import { enqueueCampaign, isSuppressed } from '../../src/emailCampaigns.js';
import { getSender, resolveEmailConfig, identityFrom } from '../../src/emailProviders/index.js';
import { buildUnsubscribeUrl, renderCampaignHtml } from '../../src/emailCampaignRender.js';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireCronAuth(req, res)) return;
  const db = await getDb();
  const campaigns = db.collection('email_campaigns');
  const recipients = db.collection('email_campaign_recipients');
  const now = new Date();
// Promote due scheduled campaigns (enqueue their audience).
const dueScheduled = await campaigns.find({ status: 'scheduled', scheduledAt: { $lte: now.toISOString() } }).toArray();
for (const campaign of dueScheduled) {
  const total = await enqueueCampaign(db, campaign);
  await campaigns.updateOne({ _id: campaign._id }, { $set: { status: 'queued', stats: { total, sent: 0, failed: 0, skipped: 0 }, updatedAt: new Date() } });
}

const config = await resolveEmailConfig(db);
let processed = 0;
let budget = CAMPAIGN_DISPATCH_BATCH;

const active = await campaigns
  .find({ status: { $in: ['queued', 'sending'] } })
  .sort({ updatedAt: 1 })
  .toArray();

for (const campaign of active) {
  if (budget <= 0) break;

  // Respect a future scheduledAt on queued campaigns.
  if (campaign.scheduledAt && new Date(campaign.scheduledAt).getTime() > now.getTime()) continue;

  const sender = getSender(campaign.provider);
  if (!sender.isConfigured()) continue;

  if (campaign.status !== 'sending') {
    await campaigns.updateOne({ _id: campaign._id }, { $set: { status: 'sending', startedAt: campaign.startedAt ?? new Date(), updatedAt: new Date() } });
  }

  const from = identityFrom({ ...config, fromName: campaign.fromName || config.fromName });
  const campaignId = String(campaign._id);

  const batch = await recipients.find({ campaignId, status: 'pending' }).limit(budget).toArray();

  for (const r of batch) {
    budget -= 1;
    processed += 1;

    // Re-check suppression (always) and consent (for opt-in `to` rows).
    const suppressed = await isSuppressed(db, r.email);
    let skip = suppressed;
    if (!skip && r.kind === 'to' && r.userId && ObjectId.isValid(String(r.userId))) {
      const user = await db.collection('users').findOne({ _id: new ObjectId(String(r.userId)) }, { projection: { 'emailPreferences.marketing': 1 } });
      if (user?.emailPreferences?.marketing === false) skip = true;
    }
    if (skip) {
      await recipients.updateOne({ _id: r._id }, { $set: { status: 'skipped', error: 'suppressed/unsubscribed', updatedAt: new Date() } });
      await campaigns.updateOne({ _id: campaign._id }, { $inc: { 'stats.skipped': 1 } });
      continue;
    }

    const unsubscribeUrl = buildUnsubscribeUrl(String(r.unsubToken));
    const html = renderCampaignHtml(campaign.content.body, campaign.content.format, {
      firstName: r.firstName ?? null,
      email: r.email,
      unsubscribeUrl,
      preheader: campaign.preheader ?? null,
    });

    const result = await sender.send(
      {
        to: r.email,
        subject: campaign.subject,
        html,
        replyTo: campaign.replyTo ?? undefined,
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>` },
      },
      from,
    );

    if (result.ok) {
      await recipients.updateOne(
        { _id: r._id },
        {
          $set: {
            status: 'sent',
            providerMessageId: result.providerMessageId ?? null,
            error: null,
            updatedAt: new Date(),
          },
          $inc: { attempts: 1 },
        },
      );
      await campaigns.updateOne({ _id: campaign._id }, { $inc: { 'stats.sent': 1 } });
    } else {
      await recipients.updateOne({ _id: r._id }, { $set: { status: 'failed', error: result.error ?? 'send failed', updatedAt: new Date() }, $inc: { attempts: 1 } });
      await campaigns.updateOne({ _id: campaign._id }, { $inc: { 'stats.failed': 1 } });
    }
  }
// Finalize when nothing is left pending.
const remaining = await recipients.countDocuments({ campaignId, status: 'pending' });
if (remaining === 0) {
  const sentCount = await recipients.countDocuments({ campaignId, status: 'sent' });
  await campaigns.updateOne(
    { _id: campaign._id },
    {
      $set: {
        status: sentCount > 0 ? 'sent' : 'failed',
        completedAt: new Date(),
        updatedAt: new Date(),
      },
    },
  );
}
}

    return res.status(200).json({ success: true, data: { processed } });
}
