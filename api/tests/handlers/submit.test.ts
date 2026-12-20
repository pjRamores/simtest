import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { requireSessionAccess } from '../../src/examHelpers.js';
import { addCardsForQuestions } from '../../src/practice.js';
import handler from '../../functions/exam/submit.js';

vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examHelpers.js')>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

vi.mock('../../src/practice.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/practice.js')>();
  return { ...actual, addCardsForQuestions: vi.fn().mockResolvedValue({ created: 0, existing: 0 }) };
});

const rawRequireSession = vi.mocked(requireSessionAccess);
const mockRequireSession = {
  mockResolvedValue: (v: any) => rawRequireSession.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSession.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};
const mockAddCardsForQuestions = vi.mocked(addCardsForQuestions);

function makeSessionDb(session: unknown, questionDocs: unknown[]) {
  const sessionsColl = makeCollection({
    findOne: vi.fn().mockResolvedValue(session),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
  });
  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue({
      project: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue(questionDocs),
    }),
  });
  return {
    db: makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl }),
    sessionsColl,
  };
}
describe('POST /exam/:sessionId/submit handler', () => {
  const sessionOid = new ObjectId();
  const userOid = new ObjectId();
  beforeEach(() => {
    vi.clearAllMocks();
    mockAddCardsForQuestions.mockResolvedValue({ created: 0, existing: 0 });
  });

  it('returns 405 for non-POST methods', async () => {
    mockRequireSession.mockResolvedValue(null as any);
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
  });

  it('returns 404 when session does not exist', async () => {
    const { db } = makeSessionDb(null, []);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/session not found/i);
  });

  it('returns 400 for abandoned sessions', async () => {
    const { db } = makeSessionDb({ status: 'abandoned', questions: [] }, []);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/abandoned/i);
  });

  it('returns cached score immediately without re-scoring completed sessions', async () => {
    const cached = {
      total: 5,
      correct: 4,
      incorrect: 1,
      unanswered: 0,
      percentage: 80,
      bySubject: {},
    };
    const { db } = makeSessionDb({ status: 'completed', score: cached, questions: [] }, []);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.alreadyScored).toBe(true);
    expect((res.body as any).data.score).toEqual(cached);
  });

  // --- Core shuffle-correctness tests ---

  it('uses session-stored correctAnswer instead of DB correctAnswer', async () => {
    const qId = new ObjectId();
    const session = {
      status: 'in_progress',
      questions: [
        {
          questionId: qId,
          userAnswer: 'B', // user chose B
          timeSpent: 12,
          correctAnswer: 'B', // session key says B is the correct shuffled label
        },
      ],
    };
    // DB says the original answer was "D" — but session key takes precedence
    const { db, sessionsColl } = makeSessionDb(session, [{ _id: qId, correctAnswer: 'D', subjectArea: 'Science' }]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    // Session key "B" matches userAnswer "B" -> correct
    expect((res.body as any).data.score.correct).toBe(1);
    expect((res.body as any).data.score.incorrect).toBe(0);

    // Confirm the stored session entry marks it correct
    const updatedQuestions = sessionsColl.updateOne.mock.calls[0][1].$set.questions;
    expect(updatedQuestions[0].isCorrect).toBe(true);
  });
  it('marks wrong when user answer does not match session-stored key', async () => {
    const qId = new ObjectId();
    const session = {
      status: 'in_progress',
      questions: [
        {
          questionId: qId,
          userAnswer: 'A', // user chose A
          timeSpent: 8,
          correctAnswer: 'C', // session key says C is correct
        },
      ],
    };
    const { db } = makeSessionDb(session, [
      { _id: qId, correctAnswer: 'B', subjectArea: 'Mathematics' }, // DB key ignored
    ]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.score.correct).toBe(0);
    expect((res.body as any).data.score.incorrect).toBe(1);
  });

  it('falls back to DB correctAnswer for legacy sessions without stored session key', async () => {
    const qId = new ObjectId();
    const session = {
      status: 'in_progress',
      questions: [
        {
          questionId: qId,
          userAnswer: 'D', // user chose D
          timeSpent: 7,
          // no correctAnswer field — legacy session
        },
      ],
    };
    const { db } = makeSessionDb(session, [
      { _id: qId, correctAnswer: 'D', subjectArea: 'Science' }, // DB says D is correct
    ]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    // DB fallback: "D" matches userAnswer "D" → correct
    expect((res.body as any).data.score.correct).toBe(1);
  });

  it('correctly counts unanswered, correct, and incorrect in mixed sessions', async () => {
    const q1 = new ObjectId();
    const q2 = new ObjectId();
    const q3 = new ObjectId();
    const q4 = new ObjectId();

    const session = {
      status: 'in_progress',
      questions: [
        { questionId: q1, userAnswer: 'A', timeSpent: 5, correctAnswer: 'A' }, // correct (session key)
        { questionId: q2, userAnswer: null, timeSpent: null }, // unanswered
        { questionId: q3, userAnswer: 'B', timeSpent: 9, correctAnswer: 'C' }, // incorrect (session key)
        { questionId: q4, userAnswer: 'D', timeSpent: 11 }, // correct via DB fallback
      ],
    };
    const { db } = makeSessionDb(session, [
      { _id: q1, correctAnswer: 'X', subjectArea: 'Science' }, // DB key ignored
      { _id: q2, correctAnswer: 'B', subjectArea: 'Science' }, // unanswered — doesn't matter
      { _id: q3, correctAnswer: 'A', subjectArea: 'Mathematics' }, // DB key ignored
      { _id: q4, correctAnswer: 'D', subjectArea: 'Mathematics' }, // DB fallback: D = correct
    ]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    const score = (res.body as any).data.score;
    expect(score.total).toBe(4);
    expect(score.correct).toBe(2);
    expect(score.incorrect).toBe(1);
    expect(score.unanswered).toBe(1);
    expect(score.percentage).toBe(44);
  });
  it('calculates per-subject breakdown and percentage correctly', async () => {
    const lp1 = new ObjectId();
    const lp2 = new ObjectId();
    const math1 = new ObjectId();

    const session = {
      status: 'in_progress',
      questions: [
        { questionId: lp1, userAnswer: 'A', timeSpent: 5, correctAnswer: 'A' }, // correct LP
        { questionId: lp2, userAnswer: 'B', timeSpent: 5, correctAnswer: 'C' }, // incorrect LP
        { questionId: math1, userAnswer: 'D', timeSpent: 5, correctAnswer: 'D' }, // correct Math
      ],
    };
    const { db } = makeSessionDb(session, [
      { _id: lp1, correctAnswer: 'X', subjectArea: 'Language Proficiency' },
      { _id: lp2, correctAnswer: 'X', subjectArea: 'Language Proficiency' },
      { _id: math1, correctAnswer: 'X', subjectArea: 'Mathematics' },
    ]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    const bySubject = (res.body as any).data.score.bySubject;
    expect(bySubject['Language Proficiency']).toEqual({ correct: 1, total: 2, percentage: 50 });
    expect(bySubject['Mathematics']).toEqual({ correct: 1, total: 1, percentage: 100 });
    expect(bySubject['Science']).toEqual({ correct: 0, total: 0, percentage: 0 });
    expect(bySubject['Reading Comprehension']).toEqual({ correct: 0, total: 0, percentage: 0 });
  });

  it('persists completed status and score to the session document', async () => {
    const qId = new ObjectId();
    const session = {
      status: 'in_progress',
      questions: [{ questionId: qId, userAnswer: 'A', timeSpent: 5, correctAnswer: 'A' }],
    };
    const { db, sessionsColl } = makeSessionDb(session, [{ _id: qId, correctAnswer: 'X', subjectArea: 'Science' }]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    const updateCriteria = sessionsColl.updateOne.mock.calls[0];
    const setPayload = updateCriteria[1].$set;
    expect(setPayload.status).toBe('completed');
    expect(setPayload.completedAt).toBeInstanceOf(Date);
    expect(setPayload.score).toBeDefined();
    expect(setPayload.score.correct).toBe(1);
  });

  it('creates manual practice cards for flagged questions and excludes them from incorrect auto-enroll', async () => {
    const flaggedCorrectId = new ObjectId();
    const flaggedIncorrectId = new ObjectId();
    const plainIncorrectId = new ObjectId();
    const session = {
      status: 'in_progress',
      questions: [
        { questionId: flaggedCorrectId, userAnswer: 'A', timeSpent: 5, correctAnswer: 'A' },
        { questionId: flaggedIncorrectId, userAnswer: 'B', timeSpent: 5, correctAnswer: 'C' },
        { questionId: plainIncorrectId, userAnswer: 'C', timeSpent: 5, correctAnswer: 'D' },
      ],
    };
    const { db } = makeSessionDb(session, [
      { _id: flaggedCorrectId, correctAnswer: 'A', subjectArea: 'Science' },
      { _id: flaggedIncorrectId, correctAnswer: 'C', subjectArea: 'Mathematics' },
      { _id: plainIncorrectId, correctAnswer: 'D', subjectArea: 'Language Proficiency' },
    ]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });
    mockAddCardsForQuestions.mockResolvedValueOnce({ created: 2, existing: 0 }).mockResolvedValueOnce({ created: 1, existing: 0 });

    const req = makeMockRequest({
      method: 'POST',
      body: { flaggedQuestionIds: [flaggedCorrectId.toString(), flaggedIncorrectId.toString()] },
    });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(mockAddCardsForQuestions).toHaveBeenCalledTimes(2);
    expect(mockAddCardsForQuestions).toHaveBeenNthCalledWith(
      1,
      db,
      userOid,
      [
        { questionId: flaggedCorrectId, subjectArea: 'Science' },
        { questionId: flaggedIncorrectId, subjectArea: 'Mathematics' },
      ],
      'manual',
    );
    expect(mockAddCardsForQuestions).toHaveBeenNthCalledWith(2, db, userOid, [{ questionId: plainIncorrectId, subjectArea: 'Language Proficiency' }], 'exam_incorrect');
    expect((res.body as any).data.practiceCardsAdded).toBe(3);
  });
});
