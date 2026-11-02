import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { extractToken } from '../../src/auth.js';
import { getDb } from '../../src/db.js';
import { getExamDbForRequest } from '../../src/examRequest.js';

type Period = 'week' | 'month' | 'all';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
// Auth-required (per spec: "Public or auth required (configurable)").
// We require auth so we can highlight the current user.
const payload = extractToken(req);
if (!payload) return res.status(401).json({ success: false, error: 'Unauthorized' });

const periodRaw = (req.query.period as string) || 'all';
const period: Period = periodRaw === 'week' || periodRaw === 'month' ? periodRaw : 'all';

const now = Date.now();
const cutoff = period === 'week' ? new Date(now - 7 * 86_400_000) : period === 'month' ? new Date(now - 30 * 86_400_000) : null;

const examDb = await getExamDbForRequest(req);
const coreDb = await getDb();

const match: Record<string, unknown> = { status: 'completed' };
if (cutoff) match.completedAt = { $gte: cutoff };

const rows = await examDb
  .collection('exam_sessions')
  .aggregate([
    { $match: match },
    {
      $group: {
        _id: '$userId',
        averageScore: { $avg: '$score.percentage' },
        examsCompleted: { $sum: 1 },
      },
    },
    { $sort: { averageScore: -1, examsCompleted: -1 } },
    { $limit: 100 }, // safety cap before cross-DB user lookup
])
.toArray();

// Users live in the core DB, so resolve display names separately
// instead of a $lookup (which cannot span databases).
const topUserIds = rows.map((r) => r._id as ObjectId);
const users = topUserIds.length
  ? await coreDb
      .collection('users')
      .find({ _id: { $in: topUserIds } })
      .project({ firstName: 1, lastName: 1 })
      .toArray()
  : [];
const userById = new Map(users.map((u) => [u._id.toString(), u]));

const meId = payload.userId;

const data = rows
  .filter((r) => userById.has((r._id as ObjectId).toString()))
  .slice(0, 20)
  .map((r, idx) => {
    const u = userById.get((r._id as ObjectId).toString());
    const lastName = u?.lastName;
    const lastInitial = typeof lastName === 'string' && lastName.length > 0 ? `${lastName[0].toUpperCase()}.` : '';
    return {
      rank: idx + 1,
      firstName: u?.firstName ?? 'Student',
      lastInitial,
      averageScore: Math.round((r.averageScore as number) ?? 0),
      examsCompleted: r.examsCompleted as number,
      isMe: (r._id as ObjectId).toString() === meId,
    };
  });
// If current user isn't in the top 20, append their position separately.
let me: (typeof data) [number] | null = null;
if (!data.some((r) => r.isMe)) {
  const myRow = await examDb
    .collection('exam_sessions')
    .aggregate([
      { $match: { ...match, userId: new ObjectId(meId) } },
      {
        $group: {
          _id: '$userId',
          averageScore: { $avg: '$score.percentage' },
          examsCompleted: { $sum: 1 },
        },
      },
    ])
    .toArray();

  if (myRow.length > 0) {
    const myAvg = Math.round((myRow[0].averageScore as number) ?? 0);
    // Compute approximate rank by counting users with strictly higher average
    const higher = await examDb
      .collection('exam_sessions')
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: '$userId',
            avg: { $avg: '$score.percentage' },
          },
        },
        { $match: { avg: { $gt: myAvg } } },
        { $count: 'n' },
      ])
      .toArray();

    const meUser = await coreDb.collection('users').findOne({ _id: new ObjectId(meId) }, { projection: { firstName: 1, lastName: 1 } });

    me = {
      rank: ((higher[0]?.n as number) ?? 0) + 1,
      firstName: meUser?.firstName ?? 'You',
      lastInitial: typeof meUser?.lastName === 'string' && meUser.lastName.length > 0 ? `${meUser.lastName[0].toUpperCase()}.` : '',
      averageScore: myAvg,
      examsCompleted: myRow[0].examsCompleted as number,
      isMe: true,
    };
  }
}

return res.status(200).json({
  success: true,
  data: { period, leaderboard: data, me },
});
}
