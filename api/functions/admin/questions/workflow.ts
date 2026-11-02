import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getExamDbForRequest } from '../../../src/examRequest.js';
import { getDb } from '../../../src/db.js';
import { logActivity } from '../../../src/activityLog.js';
import { canTransitionQuestionStatus, type QuestionPublicationStatus } from '../../../src/questionManagement.js';
import { syncQuestionSetPublishedCounts } from '../../../src/questionSetSync.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method === 'POST') {
    return updateWorkflow(req, res, admin._id);
  }

  if (req.method === 'GET') {
    if (String(req.query.kind ?? '') === 'transitions') {
      return listTransitions(req, res);
    }
    return listVersions(req, res);
  }

  res.setHeader('Allow', 'GET,POST');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}

async function updateWorkflow(req: VercelRequest, res: VercelResponse, adminId: ObjectId) {
  const id = String(req.query.id ?? '');
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid question id' });
  }
  const oid = new ObjectId(id);

  const nextStatus = normalizeStatus(req.body?.status);
  if (!nextStatus) {
    return res.status(400).json({ success: false, error: 'status must be draft, in_review, published, or archived' });
  }

  const note = String(req.body?.note ?? '').trim();
  const db = await getExamDbForRequest(req);
  const questions = db.collection('questions');

  const current = await questions.findOne({ _id: oid });
  if (!current) return res.status(404).json({ success: false, error: 'Question not found' });

  const currentStatus = normalizeStatus(current.publicationStatus) ?? 'draft';
  if (!canTransitionQuestionStatus(currentStatus, nextStatus)) {
    return res.status(409).json({
      success: false,
      error: `Cannot transition from ${currentStatus} to ${nextStatus}`,
    });
  }

  const now = new Date();
  // A status transition is not a content change, so the content version is left untouched.
  const version = Math.max(1, Number(current.version ?? 1));

  await questions.updateOne(
    { _id: oid },
    {
      $set: {
        publicationStatus: nextStatus,
        isDraft: nextStatus !== 'published',
        publishedAt: nextStatus === 'published' ? now : null,
        publishedBy: nextStatus === 'published' ? adminId : null,
        workflowNote: note || null,
        updatedAt: now,
      },
    },
  );

  await syncQuestionSetPublishedCounts(db, String(current.setId ?? '').trim());

  await logActivity(db, {
    actorId: adminId,
    actorRole: 'admin',
    action: 'question.workflow_transition',
    targetType: 'question',
    targetId: oid,
    metadata: { from: currentStatus, to: nextStatus, note, version },
  });

  return res.status(200).json({
    success: true,
    data: {
      questionId: oid.toString(),
      from: currentStatus,
      to: nextStatus,
      version,
      updatedAt: now.toISOString(),
    },
  });
}
async function listVersions(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id ?? '');
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid question id' });
  }
  const oid = new ObjectId(id);

  const db = await getExamDbForRequest(req);
  const versions = await db.collection('question_versions').find({ questionId: oid }).sort({ version: -1 }).limit(50).toArray();

  return res.status(200).json({
    success: true,
    data: {
      items: versions.map((v) => ({
        _id: v._id.toString(),
        questionId: v.questionId.toString(),
        version: v.version,
        editedBy: v.editedBy?.toString() ?? null,
        editedAt: v.editedAt,
        note: v.note ?? '',
      })),
    },
  });
}

async function listTransitions(req: VercelRequest, res: VercelResponse) {
  const id = String(req.query.id ?? '');
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid question id' });
  }
  const oid = new ObjectId(id);

  const db = await getExamDbForRequest(req);
  const entries = await db
    .collection('activity_log')
    .find({ targetType: 'question', targetId: oid, action: 'question.workflow_transition' })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  // Actor identities live in the main (non-exam) database.
  const actorIds = [...new Set(entries.map((e) => e.actorId?.toString()).filter(Boolean) as string[])];
  const actorMap: Record<string, string> = {};
  if (actorIds.length > 0) {
    const mainDb = await getDb();
    const users = await mainDb
      .collection('users')
      .find({ _id: { $in: actorIds.map((a) => new ObjectId(a)) } }, { projection: { email: 1, name: 1 } })
      .toArray();
    for (const u of users) {
      actorMap[u._id.toString()] = (u.email as string) ?? (u.name as string) ?? '';
    }
  }

  return res.status(200).json({
    success: true,
    data: {
      items: entries.map((e) => {
        const actorId = e.actorId?.toString() ?? null;
        const meta = (e.metadata ?? {}) as { from?: string; to?: string; note?: string };
        return {
          _id: e._id.toString(),
          actorId,
          actorName: actorId ? actorMap[actorId] || null : null,
          from: meta.from ?? null,
          to: meta.to ?? null,
          note: meta.note ?? '',
          createdAt: e.createdAt,
        };
      }),
    },
  });
}

function normalizeStatus(input: unknown): QuestionPublicationStatus | null {
  const value = String(input ?? '').trim();
  if (value === 'draft') return 'draft';
  if (value === 'in_review') return 'in_review';
  if (value === 'published') return 'published';
  if (value === 'archived') return 'archived';
  return null;
}
