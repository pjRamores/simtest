import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as bcrypt from '@node-rs/bcrypt';
import { requireUser } from '../src/auth.js';
import { getDb } from '../src/db.js';
import { executeDeletion } from '../src/dataRequests.js';

/**
 * DELETE /api/account - permanently delete the caller's own account.
 * Body: { confirmation: 'DELETE', password?: string }.
 *
 * Requires the literal confirmation string plus the account password when
 * one is set, then runs the same full-scope purge as a confirmed
 * data-deletion request (deletionType 'user_requested').
 *
 * POST /api/account - update the caller's profile names.
 * Body: { firstName?: string, lastName?: string }.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requireUser(req, res);
  if (!user) return;
  const db = await getDb();

  if (req.method === 'POST') {
    const body = (req.body ?? {}) as { firstName?: unknown; lastName?: unknown };
    const patch: Record<string, string> = {};
    for (const key of ['firstName', 'lastName'] as const) {
      if (body[key] === undefined) continue;
      const value = String(body[key] ?? '').trim();
      if (!value) return res.status(400).json({ success: false, error: `${key} must not be empty.` });
      patch[key] = value;
    }
    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ success: false, error: 'Nothing to update.' });
    }
    await db.collection('users').updateOne({ _id: user._id }, { $set: { ...patch, updatedAt: new Date() } });
    const updated = await db.collection('users').findOne({ _id: user._id });
    return res.status(200).json({
      success: true,
      data: { firstName: updated?.firstName ?? null, lastName: updated?.lastName ?? null },
    });
  }

  if (req.method === 'DELETE') {
    const body = (req.body ?? {}) as { confirmation?: unknown; password?: unknown };
    if (body.confirmation !== 'DELETE') {
      return res.status(400).json({ success: false, error: 'Type DELETE to confirm account deletion.' });
    }
    const fresh = await db.collection('users').findOne({ _id: user._id });
    if (!fresh) return res.status(404).json({ success: false, error: 'Account not found.' });
    const storedHash: string | null = (fresh.auth?.passwordHash ?? fresh.passwordHash ?? null) as string | null;
    if (storedHash) {
      const password = String(body.password ?? '');
      if (!password || !(await bcrypt.verify(password, storedHash))) {
        return res.status(401).json({ success: false, error: 'Incorrect password.' });
      }
    }
    await executeDeletion({
      db,
      userId: user._id,
      scope: 'full',
      retainAnonymizedStats: false,
      deletionType: 'user_requested',
      executedBy: user._id,
    });
    return res.status(200).json({ success: true, data: { deleted: true } });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
