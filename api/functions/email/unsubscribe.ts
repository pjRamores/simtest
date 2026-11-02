/**
 * Public unsubscribe endpoint. Given a per-recipient token, adds the address
 * to the suppression list and clears the user's marketing consent. Idempotent
 * and safe to call without authentication (the token is unguessable).
 * 
 * GET|POST /api/email/unsubscribe?token=...
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { getDb } from '../../src/db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = String(req.query.token ?? (req.body ?? {}).token ?? '').trim();
  if (!token) return res.status(400).json({ success: false, error: 'Missing token' });

  const db = await getDb();
  const recipient = await db.collection('email_campaign_recipients').findOne({ unsubToken: token });
  if (!recipient) {
    // Don't reveal token validity; report success so scanners can't probe.
    return res.status(200).json({ success: true, data: { unsubscribed: true } });
  }

  const email = String(recipient.email).toLowerCase();
  await db.collection('email_suppressions').updateOne({ email }, { $setOnInsert: { email, reason: 'unsubscribe', createdAt: new Date() } }, { upsert: true });
  if (recipient.userId && ObjectId.isValid(String(recipient.userId))) {
    await db
      .collection('users')
      .updateOne({ _id: new ObjectId(String(recipient.userId)) }, { $set: { 'emailPreferences.marketing': false, updatedAt: new Date() } })
      .catch(() => undefined);
  }

  return res.status(200).json({ success: true, data: { unsubscribed: true, email } });
}
