/**
 * GET /api/admin/users/export
 * Streams a CSV of users matching the same filters as the list view.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { getExamDbForRequest } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  const db = await getDb();
  const examDb = await getExamDbForRequest(req);
  const search = (req.query.search as string | undefined)?.trim();
  const role = req.query.role as string | undefined;
  const isActive = req.query.isActive;
  const isVerified = req.query.isVerified;

  const match: Record<string, unknown> = {};
  if (role && (role === 'admin' || role === 'reviewee')) match.role = role;
  if (isActive === 'true') match.isActive = true;
  if (isActive === 'false') match.isActive = false;
  if (isVerified === 'true') match.isVerified = true;
  if (isVerified === 'false') match.isVerified = false;
  if (search) {
    const r = new RegExp(search.replace(/[.*+?^${()}|[\]\\]/g, '\\$&'), 'i');
    match.$or = [{ email: r }, { firstName: r }, { lastName: r }];
  }

  // Hard cap: the export materializes every row in memory before sending.
  const MAX_EXPORT_ROWS = 20000;
  const users = await db
    .collection('users')
    .aggregate([
      { $match: match },
      {
        $project: {
            firstName: 1,
            lastName: 1,
            email: 1,
            role: 1,
            isActive: 1,
            isVerified: 1,
            createdAt: 1,
            lastLoginAt: 1,
        },
      },
      { $limit: MAX_EXPORT_ROWS },
    ])
    .toArray();

  // Exam stats come from the selected exam's DB (no cross-DB $lookup).
  const userIds = users.map((u) => u._id).filter((id): id is ObjectId => id instanceof ObjectId);
  const statRows = userIds.length
    ? await examDb
      .collection('exam_sessions')
      .aggregate([{ $match: { userId: { $in: userIds }, status: 'completed' } }, { $group: { _id: '$userId', n: { $sum: 1 }, avg: { $avg: '$score.percentage' } } } ])
    .toArray()
    : [];
  
  const statById = new Map();
  for (const r of statRows) {
    statById.set(String(r._id), { n: r.n, avg: r.avg });
  }
  
  // Add exam stats to user objects
  for (const u of users) {
    const s = statById.get(String(u._id));
    u.examCount = s?.n ?? 0;
    u.averageScore = s?.avg;
  }

  const headers = ['id', 'firstName', 'lastName', 'email', 'role', 'isActive', 'isVerified', 'createdAt', 'lastLoginAt', 'examCount', 'averageScore'];

  const rows = users.map((u) => [
    u._id.toString(),
    u.firstName ?? '',
    u.lastName ?? '',
    u.email ?? '',
    u.role ?? 'reviewee',
    String(u.isActive ?? true),
    String(u.isVerified ?? false),
    u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt ?? ''),
    u.lastLoginAt instanceof Date ? u.lastLoginAt.toISOString() : String(u.lastLoginAt ?? ''),
    String(u.examCount ?? 0),
    typeof u.averageScore === 'number' ? String(Math.round(u.averageScore * 10) / 10) : '',
 ]);

  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');

  await logActivity(db, {
    actorId: admin._id,
    actorRole: 'admin',
    action: 'user.exported',
    targetType: 'user',
    targetId: null,
    metadata: { count: rows.length },
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="users-${Date.now()}.csv"`);
  return res.status(200).send(csv);
}

function csvCell(value: string): string {
  // Neutralize formula injection: spreadsheet apps execute cells starting
  // with =,+,-,@ even when quoted.
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  const needsQuote = /[",\n]/.test(safe);
  const escaped = safe.replace(/"/g, '""');
  return needsQuote ? `"${escaped}"` : escaped;
}
