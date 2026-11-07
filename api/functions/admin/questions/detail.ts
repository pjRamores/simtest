/**
 * Question detail / update / soft-delete.
 *
 * GET    /api/admin/questions/:id
 * PUT    /api/admin/questions/:id
 * DELETE /api/admin/questions/:id    (soft delete)
 *
 * The `:id` route param is supplied by Vercel's rewrite rules.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../../src/auth.js';
import { getExamDbForRequest, getExamSlug } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';
import { syncQuestionSetPublishedCounts } from '../../../src/questionSetSync.js';
import { getExamSubjectKeys } from '@simtest/shared';
import { normalizeQuestionSource, validateQuestionPayload } from './index.js';
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const id = String(req.query.id ?? '');
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, error: 'Invalid question id' });
  }
  const oid = new ObjectId(id);
  const db = await getExamDbForRequest(req);
  const col = db.collection('questions');

  if (req.method === 'GET') {
    const doc = await col.findOne({ _id: oid });
    if (!doc) return res.status(404).json({ success: false, error: 'Question not found' });
    const flagHistory = await db.collection('question_flags').find({ questionId: oid }).sort({ createdAt: -1 }).limit(50).toArray();
    const usageCount = await db.collection('exam_sessions').countDocuments({ 'questions.questionId': oid });
    return res.status(200).json({
      success: true,
      data: {
        question: {
          ...doc,
          _id: doc._id.toString(),
          passageId: doc.passageId?.toString() ?? null,
        },
        usageCount,
        flagHistory: flagHistory.map((f) => ({
          ...f,
          _id: f._id.toString(),
          questionId: f.questionId.toString(),
          userId: f.userId?.toString() ?? null,
        })),
      },
    });
  }
  if (req.method === 'PUT') {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validation = validateQuestionPayload(body, getExamSubjectKeys(getExamSlug(req)));
    if (!validation.ok) {
      return res.status(400).json({ success: false, error: validation.error });
    }
    const existing = await col.findOne({ _id: oid });
    if (!existing) return res.status(404).json({ success: false, error: 'Question not found' });
    const previousSetId = String(existing.setId ?? '').trim();

    const changedFields: string[] = [];
    const previousValues: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(validation.value)) {
      if (JSON.stringify((existing as Record<string, unknown>)[k]) !== JSON.stringify(v)) {
        changedFields.push(k);
        previousValues[k] = (existing as Record<string, unknown>)[k];
      }
    }

    const now = new Date();
    const contentChanged = changedFields.length > 0;
    const currentVersion = Math.max(1, Number(existing.version ?? 1));
    const nextVersion = contentChanged ? currentVersion + 1 : currentVersion;

    if (contentChanged) {
      await db.collection('question_versions').insertOne({
        questionId: oid,
        version: currentVersion,
        snapshot: {
          subjectArea: existing.subjectArea,
          subtopic: existing.subtopic,
          difficulty: existing.difficulty,
          type: existing.type,
          questionText: existing.questionText,
          choices: existing.choices,
          correctAnswer: existing.correctAnswer,
          rationale: existing.rationale,
          tags: existing.tags ?? [],
          contentBlocks: existing.contentBlocks ?? [],
          publicationStatus: existing.publicationStatus ?? 'draft',
        },
        editedBy: admin._id,
        editedAt: now,
        note: 'Content edit',
      });
    }

    const setFields: Record<string, unknown> = { ...validation.value, version: nextVersion, updatedAt: now };
    if (body.source !== undefined) setFields.source = normalizeQuestionSource(body.source);
    await col.updateOne(
      { _id: oid },
      {
        $set: setFields,
        $push: {
          editHistory: {
            editedBy: admin._id,
            editedAt: now,
            changedFields,
            previousValues,
          },
        } as never,
      },
    );

    // Assignment (setId) is managed exclusively via the question-set
    // endpoints, so a content edit only re-syncs the current set counts.
    if (previousSetId) {
      await syncQuestionSetPublishedCounts(db, previousSetId);
    }

    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'question.updated',
      targetType: 'question',
      targetId: oid,
      metadata: { changedFields },
    });

    return res.status(200).json({ success: true, data: { changedFields } });
  }
  if (req.method === 'DELETE') {
    const existing = await col.findOne({ _id: oid, isDeleted: { $ne: true } }, { projection: { setId: 1 } });
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    const now = new Date();
    const result = await col.updateOne({ _id: oid, isDeleted: { $ne: true } }, { $set: { isDeleted: true, deletedAt: now, deletedBy: admin._id, updatedAt: now } });
    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }
    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'question.deleted',
      targetType: 'question',
      targetId: oid,
    });

    const setId = String(existing.setId ?? '');
    if (setId) {
      await syncQuestionSetPublishedCounts(db, setId.trim());
    }

    return res.status(200).json({ success: true, data: { deleted: true } });
  }

  res.setHeader('Allow', 'GET,PUT,DELETE');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
