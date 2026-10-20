/**
 * POST /api/practice/[sessionId]/answer
 *
 * Grades the user's answer for a card in an in-progress practice session.
 * Mutates the session card's `userAnswer` / `isCorrect` / `timeSpent`, but
 * does NOT yet advance SM-2 state (that happens on /rate). Returns the
 * correctAnswer + rationale so the UI can reveal them.
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ObjectId } from 'mongodb';
import { requireUser } from '../../src/auth.js';
import { getExamDbForRequest } from '../../../src/examRequest.js';
import { sanitizeUserAnswer } from '../../../src/examHelpers.js';
import { isAnswerCorrect, type PracticeAnswerPayload, type PracticeAnswerResponse, type UserAnswer } from '@simtest/shared';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }
  const user = await requireUser(req, res);
  if (!user) return;

  const sessionIdRaw = (req.query.sessionId ?? req.query.id) as string | undefined;
  if (!sessionIdRaw || !ObjectId.isValid(sessionIdRaw)) {
    return res.status(400).json({ success: false, error: 'Invalid sessionId' });
  }
  const sessionOid = new ObjectId(sessionIdRaw);

  const body = (req.body ?? {}) as Partial<PracticeAnswerPayload>;
  if (!body.cardId || !ObjectId.isValid(body.cardId)) {
    return res.status(400).json({ success: false, error: 'Invalid cardId' });
  }
  const cardOid = new ObjectId(body.cardId);
  const userAnswer = sanitizeUserAnswer(body.userAnswer);
  if (userAnswer === undefined) {
    return res.status(400).json({ success: false, error: 'Invalid answer payload' });
  }
  const timeSpent = typeof body.timeSpentSeconds === 'number' && body.timeSpentSeconds >= 0 ? Math.min(3600, Math.floor(body.timeSpentSeconds)) : null;

  const db = await getExamDbForRequest(req);

  const session = await db.collection('practice_sessions').findOne({ _id: sessionOid, userId: user._id });
  if (!session) {
    return res.status(404).json({ success: false, error: 'Session not found' });
  }
  if (session.status !== 'in_progress') {
    return res.status(400).json({ success: false, error: 'Session is not in progress' });
  }

  const sessionCards = (session.cards ?? []) as Array<{
    cardId: ObjectId;
    questionId: ObjectId;
    userAnswer: UserAnswer;
    isCorrect: boolean | null;
    rating: string | null;
    timeSpent: number | null;
  }>;
  const idx = sessionCards.findIndex((c) => c-cardId.toString() === cardOid.toString());
  if (idx === -1) {
    return res.status(404).json({ success: false, error: 'Card not in this session' });
  }
  const sessionCard = sessionCards[idx];

  const q = await db.collection('questions').findOne({ _id: sessionCard.questionId });
  if (!q) {
    return res.status(404).json({ success: false, error: 'Question not found' });
  }

  const spec = {
    correctAnswer: (q.correctAnswer as string | null | undefined) ?? null,
    correctAnswers: q.correctAnswers as string[] | undefined,
    correctOrder: q.correctOrder as string[] | undefined,
    correctMatches: q.correctMatches as Record<string, string> | undefined,
  };
  const isCorrect = isAnswerCorrect((q.type as string) ?? 'multiple_choice', userAnswer, spec);

  await db.collection('practice_sessions').updateOne(
    { _id: sessionOid, 'cards.cardId': cardOid },
    {
      $set: {
        [`cards.${idx}.userAnswer`]: userAnswer,
        [`cards.${idx}.isCorrect`]: isCorrect,
        [`cards.${idx}.timeSpent`]: timeSpent,
      },
    },
  );

  const data: PracticeAnswerResponse = {
    cardId: cardOid.toString(),
    isCorrect,
    correctAnswer: spec.correctAnswer,
    correctAnswers: spec.correctAnswers,
    correctOrder: spec.correctOrder,
    correctMatches: spec.correctMatches,
    rationale: (q.rationale as string) ?? '',
  };
  return res.status(200).json({ success: true, data });
}