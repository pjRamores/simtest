import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeCursor, makeMockDb } from '../helpers/mockDb.js';
import { extractToken } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { registerQuestionSetAssignment } from '../../../src/examSets.js';
import handler from '../../../functions/exam/start.js';

vi.mock('../../src/auth.js', () => ({ extractToken: vi.fn() }));
vi.mock('../../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../../src/examRequest.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examRequest.js')>();
  const dbModule = await import('../../src/db.js');
  return { ...actual, getExamDbForRequest: (_req: any) => (dbModule.getDb as any()) };
});
vi.mock('../../src/examSets.js', async () => {
  const actual = await vi importActual<typeof import('../../src/examSets.js')>('../../src/examSets.js');
  return {
    ...actual,
    registerQuestionSetAssignment: vi.fn(actual.registerQuestionSetAssignment),
  };
});

const mockGetDb = vi.mocked(getDb);
const mockExtractToken = vi.mocked(extractToken);
const mockRegisterQuestionSetAssignment = vi.mocked(registerQuestionSetAssignment);
describe('POST /exam/start handler', () => {
const userId = new ObjectId();
const defaultChoices = [
  { label: 'A', text: 'Alpha' },
  { label: 'B', text: 'Beta' },
  { label: 'C', text: 'Gamma' },
  { label: 'D', text: 'Delta' },
] as const;

function makeQuestionDoc(overrides: Record<string, unknown> = {}) {
  return {
    _id: new ObjectId(),
    subjectArea: 'Science',
    passageId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    choices: [...defaultChoices],
    correctAnswer: 'C',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockExtractToken.mockReturnValue({ userId: userId.toString(), email: 'user@example.com' });
});

it('registers question set assignment with the created exam session id', async () => {
  const qId = new ObjectId();
  const insertedSessionId = new ObjectId();

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: insertedSessionId }),
  });

  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([makeQuestionDoc({ _id: qId })]),
  };

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {}});
  const res = makeMockResponse();

  await handler(req, res);

  expect(mockRegisterQuestionSetAssignment).toHaveBeenCalled();
  const call = mockRegisterQuestionSetAssignment.mock.calls[0];
  expect(call[2]).toBe('set-default');
  expect(call[3].toString()).toBe(insertedSessionId.toString());
});

it('returns 405 for non-POST methods', async () => {
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(405);
  expect((res.body as any).error).toMatch(/method not allowed/i);
});

it('returns 401 when auth token is missing or invalid', async () => {
  mockExtractToken.mockReturnValue(null);
  const req = makeMockRequest({ method: 'POST', body: {}});
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(401);
  expect((res.body as any).error).toMatch(/unauthorized/i);
});

it('returns 503 when the question bank is empty for all subjects', async () => {
  const sessionsColl = makeCollection();
  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(makeCursor([])),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {}});
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(503);
  expect((res.body as any).error).toMatch(/question bank is empty|no eligible questions/i);
});
it('returns 201 and stores randomized choices in session document', async () => {
  const qId = new ObjectId();

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
  });

  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([makeQuestionDoc({ _id: qId, version: 3 })]),
  };

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {} });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(201);
  expect((res.body as any).success).toBe(true);
  expect((res.body as any).data.sessionId).toBeTruthy();

  // Verify the session document stored randomized choices from the handler
  const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
  const storedQ = insertedDoc.questions[0];
  expect(storedQ.choices).toBeDefined();
  expect(storedQ.choices).toHaveLength(4);
  expect(storedQ.questionVersion).toBe(3);
  expect(['A', 'B', 'C', 'D']).toContain(storedQ.correctAnswer);

  // All original choice texts must appear (just shuffled)
  const storedTexts = storedQ.choices.map((c: any) => c.text);
  expect(storedTexts).toContain('Alpha');
  expect(storedTexts).toContain('Beta');
  expect(storedTexts).toContain('Gamma');
  expect(storedTexts).toContain('Delta');

  // The stored correctAnswer label must point to the original correct text ("Gamma")
  const correctChoice = storedQ.choices.find((c: any) => c.label === storedQ.correctAnswer);
  expect(correctChoice?.text).toBe('Gamma');
});

it('answers stored in session have sessionId and totalQuestions matching response', async () => {
  const qId = new ObjectId();
  const newSessionId = new ObjectId();

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: newSessionId }),
  });

  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([
      makeQuestionDoc({
        _id: qId,
        subjectArea: 'Mathematics',
        choices: [
          { label: 'A', text: '1' },
          { label: 'B', text: '2' },
          { label: 'C', text: '3' },
          { label: 'D', text: '4' },
        ],
        correctAnswer: 'A',
      }),
    ]);
  });

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {} });
  const res = makeMockResponse();

  await handler(req, res);

  const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
  expect((res.body as any).data.sessionId).toBe(newSessionId.toString());
  expect((res.body as any).data.totalQuestions).toBe(insertedDoc.questions.length);
});
it('includes all published questions in the assigned set', async () => {
  const q1 = new ObjectId();
  const q2 = new ObjectId();

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
  });

  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([makeQuestionDoc({ _id: q1 }), makeQuestionDoc({ _id: q2 })]),
  };

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {} });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(201);
  const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
  expect(insertedDoc.questions).toHaveLength(2);
  expect((res.body as any).data.totalQuestions).toBe(2);
});

it('queries only published questions from the assigned set', async () => {
  const qId = new ObjectId();

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
  });

  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([makeQuestionDoc({ _id: qId, correctAnswer: 'A' })]),
  };

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {} });
  const res = makeMockResponse();

  await handler(req, res);

  const findQuery = questionsColl.find.mock.calls[0][0] as Record<string, unknown>;
  expect(findQuery.setId).toBe('set-default');
  expect(findQuery.publicationStatus).toBe('published');
  expect(findQuery.isDeleted).toEqual({ $ne: true });
});

it('groups questions by subject and keeps subjects contiguous', async () => {
  const science1 = makeQuestionDoc({ _id: new ObjectId(), subjectArea: 'Science' });
  const science2 = makeQuestionDoc({ _id: new ObjectId(), subjectArea: 'Science' });
  const math1 = makeQuestionDoc({ _id: new ObjectId(), subjectArea: 'Mathematics' });
  const math2 = makeQuestionDoc({ _id: new ObjectId(), subjectArea: 'Mathematics' });

  const sessionsColl = makeCollection({
    insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
  });
  const choiceFindCursor = {
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([science1, science2, math1, math2]));
  };

  const questionsColl = makeCollection({
    find: vi.fn().mockReturnValue(choiceFindCursor),
  });
  const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({ method: 'POST', body: {} });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(201);
  const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
  const orderedIds = insertedDoc.questions.map((q: any) => q.questionId.toString());
  const firstTwo = orderedIds.slice(0, 2);
  const lastTwo = orderedIds.slice(2, 4);

  const math = [math1, math2].map((d) => d._id.toString());
  const science = [science1, science2].map((d) => d._id.toString());
  const firstBlockIsMath = firstTwo.every((id: string) => math.includes(id));
  const firstBlockIsScience = firstTwo.every((id: string) => science.includes(id));
  const secondBlockIsMath = lastTwo.every((id: string) => math.includes(id));
  const secondBlockIsScience = lastTwo.every((id: string) => science.includes(id));

  expect(firstBlockIsMath || firstBlockIsScience).toBe(true);
  expect(secondBlockIsMath || secondBlockIsScience).toBe(true);
  expect(firstBlockIsMath).not.toBe(secondBlockIsMath);
});
it('keeps same-passage questions adjacent and in sequence after shuffling', async () => {
    const sessionsColl = makeCollection({
      insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
    });
    const passageId = new ObjectId();
    const passageQ1 = makeQuestionDoc({
      _id: new ObjectId(),
      subjectArea: 'Science',
      passageId,
      createdAt: new Date('2026-01-01T00:00:00.000Z')),
    });
    const passageQ2 = makeQuestionDoc({
      _id: new ObjectId(),
      subjectArea: 'Science',
      passageId,
      createdAt: new Date('2026-01-01T00:01:00.000Z')),
    });
    const standalone = makeQuestionDoc({
      _id: new ObjectId(),
      subjectArea: 'Science',
      passageId: null,
      createdAt: new Date('2026-01-01T00:02:00.000Z')),
    });

    const choiceFindCursor = {
      project: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([passageQ1, standalone, passageQ2]),
    };
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue(choiceFindCursor),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
    mockGetDb.mockResolvedValue(db as any);

    const req = makeMockRequest({ method: 'POST', body: {} });
    const res = make MockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(201);
    const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
    const orderedIds = insertedDoc.questions.map((q: any) => q.questionId.toString());
    const idx1 = orderedIds.indexOf(passageQ1._id.toString());
    const idx2 = orderedIds.indexOf(passageQ2._id.toString());

    expect(idx1).toBeGreaterThanOrEqual(0);
    expect(idx2).toBe(idx1 + 1);
});

it('persists per-subject time limits in the session config', async () => {
    const sessionsColl = makeCollection({
      insertOne: vi.fn().mockResolvedValue({ insertedId: new ObjectId() }),
    });
    const choiceFindCursor = {
      project: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([makeQuestionDoc({ _id: new ObjectId() })]),
    };
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue(choiceFindCursor),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl });
    mockGetDb.mockResolvedValue(db as any);

    const req = makeMockRequest({ method: 'POST', body: {} });
    const res = make MockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(201);
    const insertedDoc = sessionsColl.insertOne.mock.calls[0][0];
    const config = insertedDoc.config;

    expect(config.subjectTimeLimits).toBeDefined();
    const subjects = Object.keys(config.subjectTimeLimits);
    expect(subjects.length).toBeGreaterThan(0);

    // Per-subject time limits must sum to the total timeLimit (no data loss).
    const sum = subjects.reduce((acc, subject) => acc + Number(config.subjectTimeLimits[subject] ?? 0), 0);
    expect(sum).toBe(config.timeLimit);
});
}) ;