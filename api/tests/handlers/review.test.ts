import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeCursor, makeMockDb } from '../helpers/mockDb.js';
import { requireSessionAccess } from '../../src/examHelpers.js';
import handler from '../../functions/exam/review.js';

vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal(typeof import('../../src/examHelpers.js'))>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

const rawRequireSession = vi.mocked(requireSessionAccess);
const mockRequireSession = {
  mockResolvedValue: (v: any) => rawRequireSession.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSession.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};

// Original DB choices (unshuffled order)
const DB_CHOICES = [
  { label: 'A', text: 'DB A' },
  { label: 'B', text: 'DB B' },
  { label: 'C', text: 'Correct text' },
  { label: 'D', text: 'DB D' },
];

// Session-stored shuffled choices (C moved to A slot)
const SESSION_CHOICES = [
  { label: 'A', text: 'Correct text' },
  { label: 'B', text: 'DB D' },
  { label: 'C', text: 'DB A' },
  { label: 'D', text: 'DB B' },
];

function makeQuestionDoc(id: ObjectId, extra: Record<string, unknown> = {}) {
  return {
    _id: id,
    subjectArea: 'Science',
    subtopic: 'Biology',
    difficulty: 'medium',
    type: 'multiple_choice',
    passageId: null,
    questionText: 'What is H□O?',
    choices: DB_CHOICES,
    correctAnswer: 'C', // original DB correct answer
    rationale: 'It is water.',
    tags: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...extra,
  };
}

function makeDb(session: unknown, questionDocs: unknown[]) {
  const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue({
      toArray: vi.fn().mockResolvedValue(questionDocs),
    }),
  });
  const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
  return {
    db: makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl }),
    sessionsColl,
    questionsColl,
  };
}
describe('GET /exam/:sessionId/review handler', () => {
  const sessionOid = new ObjectId();
  const userOid = new ObjectId();
  const qId = new ObjectId();
const completedSession = {
    status: 'completed',
    config: { timeLimit: 30 },
    score: { total: 1, correct: 1, incorrect: 0, unanswered: 0, percentage: 100, bySubject: {} },
    startedAt: new Date(),
    completedAt: new Date(),
    questions: [
        {
            questionId: qId,
            orderIndex: 0,
            userAnswer: 'A',
            isCorrect: true,
            timeSpent: 12,
            choices: SESSION_CHOICES,
            correctAnswer: 'A', // remapped from original "C" after shuffle
        },
    ],
};

beforeEach(() => {
    vi.clearAllMocks();
});

it('returns 405 for non-GET methods', async () => {
    mockRequireSession.mockResolvedValue(null as any);
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
});

it('returns 404 when session does not exist', async () => {
    const { db } = makeDb(null, []);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/session not found/i);
});

it('returns 400 when session is still in progress', async () => {
    const { db } = makeDb({ status: 'in_progress', questions: [], []});
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/not completed/i);
});

it('returns session-stored shuffled choices and remapped correctAnswer', async () => {
    const { db } = makeDb(completedSession, [makeQuestionDoc(qId)]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const q = (res.body as any).data.questions[0];

    // Session-stored choices must be served (not DB original)
    expect(q.choices).toEqual(SESSION_CHOICES);
    // Session-stored correctAnswer "A" must be served (not original DB "C")
    expect(q.correctAnswer).toBe('A');
    // The text at the session-stored correct slot must be the original correct text
    const correctChoice = q.choices.find((c: any) => c.label === q.correctAnswer);
    expect(correctChoice?.text).toBe('Correct text');
});

it('falls back to DB choices and correctAnswer for legacy sessions without stored choices', async () => {
    const legacySession = {
        ...completedSession,
        questions: [
            // No choices / correctAnswer stored — pre-shuffle legacy session
            { questionId: qId, orderIndex: 0, userAnswer: 'C', isCorrect: true, timeSpent: 10 },
        ],
    };
    const { db } = makeDb(legacySession, [makeQuestionDoc(qId)]);
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const q = (res.body as any).data.questions[0];
    expect(q.choices).toEqual(SESSION_CHOICES);
    expect(q.correctAnswer).toBe('C'); // original DB answer
});
it('includes rationale in review response (rationale exposed after session is complete)', async () => {
  const { db } = makeDb(completedSession, [makeQuestionDoc(qId)]);
  mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();

  await handler(req, res);

  const q = (res.body as any).data.questions[0];
  expect(q.rationale).toBe('It is water.');
});

it('filters questions by subjectArea when provided', async () => {
  const scienceId = new ObjectId();
  const mathId = new ObjectId();

  const session = {
    ...completedSession,
    questions: [
      { questionId: scienceId, orderIndex: 0, userAnswer: 'A', isCorrect: true, timeSpent: 5 },
      { questionId: mathId, orderIndex: 1, userAnswer: 'B', isCorrect: false, timeSpent: 5 },
    ],
  };
  const questionDocs = [makeQuestionDoc(scienceId, { subjectArea: 'Science' }), makeQuestionDoc(mathId, { subjectArea: 'Mathematics' })];
  const { db } = makeDb(session, questionDocs);
  mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

  const req = makeMockRequest({ method: 'GET', query: { subjectArea: 'Science' } });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(200);
  const questions = (res.body as any).data.questions;
  expect(questions).toHaveLength(1);
  expect(questions[0].id).toBe(scienceId.toString());
  expect(questions[0].subjectArea).toBe('Science');
});

it('returns 400 for an invalid subjectArea filter value', async () => {
  const { db } = makeDb(completedSession, [makeQuestionDoc(qId)]);
  mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

  const req = makeMockRequest({ method: 'GET', query: { subjectArea: 'NotASubject' } });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(400);
  expect((res.body as any).error).toMatch(/invalid subjectarea/i);
});

it('returns questions in orderIndex order regardless of DB fetch order', async () => {
  const idA = new ObjectId();
  const idB = new ObjectId();
  const idC = new ObjectId();

  const session = {
    ...completedSession,
    questions: [
      { questionId: idA, orderIndex: 2, userAnswer: 'A', isCorrect: true, timeSpent: 5 },
      { questionId: idB, orderIndex: 0, userAnswer: 'B', isCorrect: true, timeSpent: 5 },
      { questionId: idC, orderIndex: 1, userAnswer: 'C', isCorrect: true, timeSpent: 5 },
    ],
  };
  const questionDocs = [makeQuestionDoc(idA), makeQuestionDoc(idB), makeQuestionDoc(idC)];
  const { db } = makeDb(session, questionDocs);
  mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();

  await handler(req, res);

  const questions = (res.body as any).data.questions;
  expect(questions[0].orderIndex).toBe(0); // idB
  expect(questions[1].orderIndex).toBe(1); // idC
  expect(questions[2].orderIndex).toBe(2); // idA
});

it('returns session metadata including score and completedAt', async () => {
  const { db } = makeDb(completedSession, [makeQuestionDoc(qId)]);
  mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();

  await handler(req, res);

  const sessionData = (res.body as any).data.session;
  expect(sessionData.status).toBe('completed');
  expect(sessionData.score).toBeDefined();
  expect(sessionData.score.percentage).toBe(100);
  expect(sessionData.completedAt).toBeTruthy();
  expect(sessionData.totalQuestions).toBe(1);
});
)};