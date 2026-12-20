import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireUser } from '../../src/auth.js';
import { getDb } from '../../src/db.js';
import { getExamDbForRequest } from '../../src/examRequest.js';
import { sanitizeUserAnswer } from '../../src/examHelpers.js';

interface SyncAnswer {
  questionId: string;
  answer: 'A' | 'B' | 'C' | 'D' | null;
  timeSpent: number;
  answeredAt: string;
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const coreDb = await getDb();
  const examDb = await getExamDbForRequest(req);
  const body = (req.body ??{}) as {
    sessionId?: string;
    answers?: SyncAnswer[];
    deviceId?: string;
    syncedAt?: string;
    offlinePeriods?: Array<{ startedAt: string; endedAt: string; durationMs: number }> | null;
  };

  if (!body.sessionId || !ObjectId.isValid(body.sessionId)) {
    return res.status(400).json({ success: false, error: 'Valid sessionId required' });
  }

  if (!Array.isArray(body.answers)) {
    return res.status(400).json({ success: false, error: 'answers array required' });
  }

  const sessionId = new ObjectId(body.sessionId);
  const session = await examDb.collection('exam_sessions').findOne({ _id: sessionId, userId: user._id });
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });

  if (session.status === 'completed') {
    return res.status(409).json({ success: false, conflictType: 'already_submitted' });
  }

  // Offline duration is per-request, not per-answer: compute once so the $inc
  // below does not multiply it by the answer count.
  const offlineMsTotal = Number((body.offlinePeriods || []).reduce((sum, p) => sum + (p.durationMs || 0), 0));
  const offlineMs = Number.isFinite(offlineMsTotal) ? Math.max(0, Math.round(offlineMsTotal)) : 0;

  let accepted = 0;
  let skipped = 0;
  const conflicts: Array<Record<string, unknown>> = [];
  for (const ans of body.answers) {
    if (!ans?.questionId || !ObjectId.isValid(ans.questionId)) {
      skipped += 1;
      continue;
    }
    // Validate like the online answer path: malformed entries are skipped,
    // never persisted raw.
    const clean = sanitizeUserAnswer(ans.answer);
    if (clean === undefined) {
      skipped += 1;
      conflicts.push({ questionId: ans.questionId, reason: 'invalid_answer' });
      continue;
    }

    const questionId = new ObjectId(ans.questionId);
    const answeredAt = new Date(ans.answeredAt || Date.now());
    const existingQuestion = (session.questions || []).find((q: { questionId: ObjectId; answeredAt?: Date | null }) => q.questionId.toString() === questionId.toString());

    if (!existingQuestion) {
      skipped += 1;
      continue;
    }

    const existingAnsweredAt = existingQuestion.answeredAt ? new Date(existingQuestion.answeredAt).getTime() : 0;
    const incomingAnsweredAt = Number.isFinite(answeredAt.getTime()) ? answeredAt.getTime() : Date.now();

    if (existingAnsweredAt > incomingAnsweredAt) {
      skipped += 1;
      conflicts.push({ questionId: ans.questionId, reason: 'server_newer' });
      continue;
    }

    const timeSpent = Number(ans.timeSpent || 0);
    const update = await examDb.collection('exam_sessions').updateOne(
      { _id: sessionId, userId: user._id, 'questions.questionId': questionId },
      {
        $set: {
          'questions.$.userAnswer': clean,
          'questions.$.timeSpent': Number.isFinite(timeSpent) ? Math.max(0, Math.round(timeSpent)) : 0,
          'questions.$.answeredAt': new Date(incomingAnsweredAt),
        },
      },
    );
    if (update.modifiedCount > 0) accepted += 1;
    else skipped += 1;

    await coreDb.collection('sync_queue').insertOne({
      userId: user._id,
      deviceId: body.deviceId || 'unknown',
      type: 'exam_answers',
      payload: {
        sessionId: body.sessionId,
        questionId: ans.questionId,
        answer: clean,
        timeSpent: ans.timeSpent,
      },
      occurredAt: new Date(incomingAnsweredAt),
      receivedAt: new Date(),
      processedAt: new Date(),
      status: 'completed',
      failureReason: null,
      retryCount: 0,
      maxRetries: Number(process.env.SYNC_MAX_RETRIES || '5'),
      conflict: null,
      sequenceNumber: accepted + skipped,
      batchId: null,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
  }

  if (accepted > 0) {
    // Device dedupe: bump lastSeenAt on the known device instead of pushing a
    // fresh-timestamped entry that $addToSet can never dedupe.
    const deviceId = body.deviceId || 'unknown';
    const deviceTouched = await examDb.collection('exam_sessions').updateOne(
      { _id: sessionId, userId: user._id, 'devices.deviceId': deviceId },
      { $set: { 'devices.$.lastSeenAt': new Date() } },
    );
    const sessionUpdate: Record<string, unknown> = {
      $inc: { 'offlineData.totalOfflineMs': offlineMs },
      $set: { 'offlineData.wasOffline': true, 'offlineData.syncedAt': new Date() },
    };
    if (deviceTouched.matchedCount === 0) {
      sessionUpdate.$push = { devices: { deviceId, firstSeenAt: new Date(), lastSeenAt: new Date() } };
    }
    await examDb.collection('exam_sessions').updateOne(
      { _id: sessionId, userId: user._id },
      sessionUpdate,
    );
  }

  return res.status(200).json({
    success: true,
    data: {
      synced: true,
      answersAccepted: accepted,
      answersSkipped: skipped,
      conflicts,
    },
  });
}
