/**
 * Admin user management – list (GET) & create (POST).
 *   GET  /api/admin/users
 *   POST /api/admin/users/create
 *
 * The create flow lives in this file as well so we can reuse the
 * email/uniqueness/role validation. The router exposes both verbs
 * via separate Vercel rewrites.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as bcrypt from '@node-rs/bcrypt';
import crypto from 'node:crypto';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { getExamDbForRequest } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';
import { sendPasswordResetEmail } from '../../../src/email.js';
import { RESET_TOKEN_EXPIRY_HOURS, validateEmail } from '@simtest/shared';

const SORT_FIELDS = new Set(['createdAt', 'lastLoginAt', 'examCount', 'averageScore', 'email']);

export default async function handler(req: VercelRequest, res: VercelResponse) {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const db = await getDb();
    const action = String(req.query.action ?? '');

    if (req.method === 'POST' && action === 'create') return createUser(req, res, admin._id, db);
    if (req.method === 'GET') return listUsers(req, res, db);

    res.setHeader('Allow', 'GET,POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
}
async function listUsers(req: VercelRequest, res: VercelResponse, db: Awaited<ReturnType<typeof getDb>>) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 20));
  const search = (req.query.search as string | undefined)?.trim();
  const role = req.query.role as string | undefined;
  const isActive = req.query.isActive;
  const isVerified = req.query.isVerified;
  const sortBy = SORT_FIELDS.has(String(req.query.sortBy)) ? String(req.query.sortBy) : 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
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

  const examDb = await getExamDbForRequest(req);

  // Exam stats live in the per-exam DB and can't be $lookup-joined to core
  // users, so we hydrate them after pagination. Sorting by an exam stat is
  // applied to the current page after hydration.
  const statSort = sortBy === 'examCount' || sortBy === 'averageScore';
  const effectiveSortBy = statSort ? 'createdAt' : sortBy;

  const aggregateBase = [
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
  ];

  const sortStage = { $sort: { [effectiveSortBy]: sortOrder } as Record<string, 1 | -1> };

  const [items, totalArr] = await Promise.all([
    db
      .collection('users')
      .aggregate([...aggregateBase, sortStage, { $skip: (page - 1) * limit }, { $limit: limit }])
      .toArray(),
    db
      .collection('users')
      .aggregate([{ $match: match }, { $count: 'n' }])
      .toArray(),
  ]);

  const total = (totalArr[0] as { n?: number } | undefined)?.n ?? 0;

  // Hydrate per-user exam stats from the selected exam's DB.
  const pageUserIds = items.map((u) => u._id).filter((id): id is ObjectId => id instanceof ObjectId);
  const statRows = pageUserIds.length
    ? await examDb
      .collection('exam_sessions')
      .aggregate([
        { $match: { userId: { $in: pageUserIds }, status: 'completed' } },
        {
          $group: {
            _id: '$userId',
            examCount: { $sum: 1 },
            averageScore: { $avg: '$score.percentage' },
            lastExamDate: { $max: '$completedAt' },
          },
        },
      ])
      .toArray()
    : [];
  const statById = new Map(statRows.map((r) => [String(r._id), r]));
  for (const u of items) {
    const s = statById.get(String(u._id));
    u.examCount = s?.examCount ?? 0;
    u.averageScore = s?.averageScore;
    u.lastExamDate = s?.lastExamDate ?? null;
  }
  if (statSort) {
    items.sort((a, b) => {
      const av = Number(a[sortBy] ?? 0);
      const bv = Number(b[sortBy] ?? 0);
      return sortOrder === 1 ? av - bv : bv - av;
    });
  }
  return res.status(200).json({
    success: true,
    data: {
      items: items.map((u) => ({
        _id: u._id.toString(),
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        role: u.role ?? 'reviewee',
        isActive: u.isActive ?? true,
        isVerified: u.isVerified ?? false,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt ?? null,
        examCount: u.examCount ?? 0,
        averageScore: typeof u.averageScore === 'number' ? Math.round(u.averageScore * 10) / 10 : null,
        lastExamDate: u.lastExamDate ?? null,
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
}

async function createUser(req: VercelRequest, res: VercelResponse, adminId: ObjectId, db: Awaited<ReturnType<typeof getDb>>) {
  const body = req.body ?? {};
  const firstName = String(body.firstName ?? '').trim();
  const lastName = String(body.lastName ?? '').trim();
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase();
  const role = body.role === 'admin' ? 'admin' : 'reviewee';
  const sendInvite = Boolean(body.sendInviteEmail);

  if (!firstName || !lastName || !email) {
    return res.status(400).json({ success: false, error: 'firstName, lastName, email are required' });
  }
  if (!validateEmail(email)) {
    return res.status(400).json({ success: false, error: 'Invalid email' });
  }

  const users = db.collection('users');
  const existing = await users.findOne({ email });
  if (existing) {
    return res.status(409).json({ success: false, error: 'A user with this email already exists.' });
  }

  // Generate a random password the user must reset on first login.
  const tempPassword = crypto.randomBytes(24).toString('base64url');
  const passwordHash = await bcrypt.hash(tempPassword, 12);
  const now = new Date();

  const insert = await users.insertOne({
    firstName,
    lastName,
    email,
    passwordHash,
    role,
    isActive: true,
    isVerified: true,
    loginCount: 0,
    lastLoginAt: null,
    deactivatedAt: null,
    deactivatedBy: null,
    notes: `${adminId.toString()}`,
    createdAt: now,
    updatedAt: now,
    createdBy: adminId,
  });

  await logActivity(db, {
    actorId: adminId,
    actorRole: 'admin',
    action: 'user.created',
    targetType: 'user',
    targetId: insert.insertedId,
    metadata: { email, role, sendInvite },
  });

  // Send a reset link so they can set their own password.
  if (sendInvite) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiry = new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
    await users.updateOne({ _id: insert.insertedId }, { $set: { resetToken: token, resetTokenExpiry: expiry, updatedAt: new Date() } });
    try {
      await sendPasswordResetEmail(email, token);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('<admin.user.create] invite email failed', err);
    }
  }

  return res.status(201).json({
    success: true,
    data: { _id: insert.insertedId.toString(), email, role, invited: sendInvite },
  });
}
