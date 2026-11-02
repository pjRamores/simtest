import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId, ObjectId as objectId } from 'mongodb';
import { requireSessionAccess, sanitizeUserAnswer } from '../../src/examHelpers.js';
import type { UserAnswer } from '@simtest/shared';

interface AnswerBody {
  questionId?: string;
  answer?: UserAnswer;
  timeSpent?: number;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ' POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const ctx = await requireSessionAccess(req, res);
  if (!ctx) return;
  const { examDb: db, sessionOid, userOid } = ctx;

  const { questionId, answer, timeSpent } = (req.body ?? {}) as AnswerBody;
  if (!questionId || !objectId.isValid(questionId)) {
    return res.status(400).json({ success: false, error: 'Invalid questionId is required' });
  }
  const sanitizedAnswer = sanitizeUserAnswer(answer);
  if (sanitizedAnswer === undefined) {
    return res.status(400).json({ success: false, error: 'Invalid answer payload' });
  }

  const session = await db.collection('exam_sessions').findOne({ _id: sessionOid, userId: userOid }, { projection: { status: 1, 'timerState.pausedAt': 1 } });

  if (!session) {
    return res.status(404).json({ success: false, error: 'Session not found' });
  }
  if (session.status !== 'in_progress') {
    return res.status(400).json({ success: false, error: 'Session is not in progress' });
  }
  if (session.timerState?.pausedAt) {
    return res.status(409).json({ success: false, error: 'Session is paused. Resume before answering.' });
  }

  const qOid = new ObjectId(questionId);
  const update = await db.collection('exam_sessions').updateOne(
    { _id: sessionOid, 'questions.questionId': qOid },
    {
      $set: {
        'questions.$.userAnswer': sanitizedAnswer,
        'questions.$.answeredAt': new Date(),
        ...(typeof timeSpent === 'number' ? { 'questions.$.timeSpent': Math.max(0, Math.round(timeSpent)) } : {}),
      },
    },
  );

  if (update.matchedCount === 0) {
    return res.status(404).json({ success: false, error: 'Question not in session' });
  }

  return res.status(200).json({ success: true, data: { saved: true } });
}
