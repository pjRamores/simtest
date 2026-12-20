import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireUser } from "../../src/auth.js";
import { getCoreDb } from "../../src/db.js";
import { getExamDbForRequest, getExamSlug } from "../../src/examRequest.js";
import { sanitizeUserAnswer } from "../../src/examHelpers.js";
import { finalizeExamSession } from "../../src/finalizeExamSession.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  const body = (req.body ?? {}) as {
    sessionId?: string;
    allAnswers?: Array<{ questionId: string; answer: string | null; timeSpent?: number; answeredAt?: string }>;
    completedAt?: string;
    offlineData?: Record<string, unknown>;
  };

  if (!body.sessionId || !ObjectId.isValid(body.sessionId)) {
    return res.status(400).json({ success: false, error: 'Valid sessionId required' });
  }

  const db = await getExamDbForRequest(req);
  const sessionId = new ObjectId(body.sessionId);
  const session = await db.collection('exam_sessions').findOne({ _id: sessionId, userId: user._id });
  if (!session) return res.status(404).json({ success: false, error: 'Session not found' });
  if (session.status === 'abandoned') {
    return res.status(400).json({ success: false, error: 'Session was abandoned' });
  }

  for (const ans of body.allAnswers || []) {
    if (!ObjectId.isValid(ans.questionId)) continue;
    // Validate like the online answer path: invalid entries clear the answer
    // instead of persisting raw client input.
    const clean = sanitizeUserAnswer(ans.answer);
    const spent = Number(ans.timeSpent ?? 0);
    const answeredAt = ans.answeredAt && !Number.isNaN(new Date(ans.answeredAt).getTime())
      ? new Date(ans.answeredAt)
      : new Date();
    await db.collection('exam_sessions').updateOne(
      { _id: sessionId, userId: user._id, 'questions.questionId': new ObjectId(ans.questionId) },
      {
        $set: {
          'questions.$.userAnswer': clean ?? null,
          'questions.$.answeredAt': answeredAt,
          'questions.$.timeSpent': Number.isFinite(spent) ? Math.max(0, Math.round(spent)) : 0,
        },
      },
    );
  }

  // Score + complete through the same atomic pipeline as online submit.
  // Note: gamification/XP for offline sessions is a follow-up (online submit
  // grants XP; offline currently records score only).
  const finalized = await finalizeExamSession({
    examDb: db,
    coreDb: await getCoreDb(),
    sessionOid: sessionId,
    userOid: user._id,
    slug: getExamSlug(req),
    examSlug: getExamSlug(req),
  });
  if (finalized.outcome === 'abandoned') {
    return res.status(400).json({ success: false, error: 'Session was abandoned' });
  }
  if (finalized.outcome === 'conflict' || finalized.outcome === 'missing') {
    return res.status(409).json({ success: false, error: 'Session was already finalized' });
  }
  const score = finalized.score;

  const offlineTotalMs = Number(
    ((body.offlineData as { totalOfflineMs?: number } | undefined)?.totalOfflineMs) || 0,
  );
  await db.collection('exam_sessions').updateOne(
    { _id: sessionId, userId: user._id },
    {
      $set: {
        offlineData: {
          wasOffline: true,
          totalOfflineMs: Number.isFinite(offlineTotalMs) ? Math.max(0, Math.round(offlineTotalMs)) : 0,
          syncedAt: new Date(),
          recoveredFrom: null,
        },
      },
    },
  );

  return res.status(200).json({
    success: true,
    data: {
      scored: true,
      score: score || null,
    },
  });
}
