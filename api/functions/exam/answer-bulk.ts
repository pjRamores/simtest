import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireSessionAccess, sanitizeUserAnswer } from '../../../src/examHelpers.js';
import type { UserAnswer } from '@simtest/shared';

interface BulkAnswer {
  questionId: string;
  answer: UserAnswer;
  timeSpent?: number;
}

interface BulkBody {
  answers?: BulkAnswer[];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const ctx = await requireSessionAccess(req, res);
  if (!ctx) return;
  const { examDb: db, sessionOid, userOid } = ctx;

  const { answers } = (req.body ?? {}) as BulkBody;
  if (!Array.isArray(answers)) {
    return res.status(400).json({ success: false, error: 'answers array required' });
  }
  if (answers.length === 0) {
    return res.status(200).json({ success: true, data: { saved: true, count: 0 } });
  }
  if (answers.length > 500) {
    return res.status(400).json({ success: false, error: 'Too many answers in one batch' });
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

  const now = new Date();
  const ops = answers
    .filter((a) => a && ObjectId.isValid(a.questionId))
    .map((a) => ({ a, sanitized: sanitizeUserAnswer(a.answer) }))
    .filter((x): x is { a: BulkAnswer; sanitized: UserAnswer } => x.sanitized !== undefined)
    .map(((a, sanitized )) => ({
      updateOne: {
        filter: {
          _id: sessionOid,
          'questions.questionId': new ObjectId(a.questionId),
        },
        update: {
          $set: {
            'questions.$.userAnswer': sanitized,
            'questions.$.answeredAt': now,
            ...(typeof a.timeSpent === 'number' ? { 'questions.$.timeSpent': Math.max(0, Math.round(a.timeSpent)) } : { }),
          },
        },
      },
    }))
  );

  if (ops.length === 0) {
    return res.status(400).json({ success: false, error: 'No valid answers in payload' });
  }

  const result = await db.collection('exam_sessions').bulkWrite(ops, { ordered: false });

  return res.status(200).json({
    success: true,
    data: { saved: true, count: result.modifiedCount },
  });
}