import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getDb } from '../src/db.js';

/**
 * GET /api/announcements - public, currently-active announcements.
 *
 * Mirrors the visibility rules of the static snapshot
 * (`getActiveStaticAnnouncements`): isActive plus the optional
 * startsAt/expiresAt window. Admin CRUD lives under
 * /api/admin/announcements.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const db = await getDb();
  const now = new Date();
  const items = await db
    .collection('announcements')
    .find({
      isActive: true,
      $and: [
        { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
        { $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }] },
      ],
    })
    .sort({ createdAt: -1 })
    .toArray();

  return res.status(200).json({
    success: true,
    data: items.map((a) => ({
      _id: String(a._id),
      title: a.title,
      message: a.message,
      type: a.type,
      isActive: a.isActive,
      startsAt: a.startsAt ? new Date(a.startsAt).toISOString() : null,
      expiresAt: a.expiresAt ? new Date(a.expiresAt).toISOString() : null,
      createdAt: new Date(a.createdAt ?? now).toISOString(),
    })),
  });
}
