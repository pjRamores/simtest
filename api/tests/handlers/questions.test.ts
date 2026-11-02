import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeCursor, makeMockDb } from '../helpers/mockDb.js';
import { requireSessionAccess } from '../../src/examHelpers.js';
import handler from '../../functions/exam/questions.js';

vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examHelpers.js')>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

const rawRequireSession = vi.mocked(requireSessionAccess);
const mockRequireSession = {
  mockResolvedValue: (v: any) => rawRequireSession.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSession.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};

// Choices as stored in the original DB document
const DB_CHOICES = [
  { label: 'A', text: 'Original A' },
  { label: 'B', text: 'Original B' },
  { label: 'C', text: 'Original C' },
  { label: 'D', text: 'Original D' },
];

// Shuffled choices stored on the session entry (C moved to position A, etc.)
const SESSION_CHOICES = [
  { label: 'A', text: 'Original C' },
  { label: 'B', text: 'Original D' },
  { label: 'C', text: 'Original A' },
  { label: 'D', text: 'Original B' },
];

function makeQuestionDoc(id: ObjectId, choices = DB_CHOICES) {
  return {
    _id: id,
    subjectArea: 'Science',
    subtopic: 'Biology',
    difficulty: 'medium',
    type: 'multiple_choice',
    passageId: null,
    questionText: 'What is H□O?',
    choices,
    tags: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
describe('GET /exam/:sessionId/questions handler', () => {
  const sessionOid = new ObjectId();
  const userOid = new ObjectId();
  const qId = new ObjectId();
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 405 for non-GET methods', async () => {
    mockRequireSession.mockResolvedValue(null as any);
    const req = makeMockRequest({ method: 'POST' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(405);
    expect((res.body as any).error).toMatch(/method not allowed/i);
  });

  it('returns 404 when the session does not exist', async () => {
    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(null) });
    const db = makeMockDb({ exam_sessions: sessionsColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(404);
    expect((res.body as any).error).toMatch(/session not found/i);
  });

  it('returns session-stored randomized choices instead of original DB choices', async () => {
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 30 },
      startedAt: new Date(),
      questions: [{ questionId: qId, orderIndex: 0, userAnswer: null, choices: SESSION_CHOICES }],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([makeQuestionDoc(qId)]),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const q = (res.body as any).data.questions[0];

    // Must serve the session-specific shuffled choices, not the DB originals
    expect(q.choices).toEqual(SESSION_CHOICES);
    expect(q.choices[0].text).toBe('Original C'); // slot A now holds original C
    expect(q.choices).not.toEqual(DB_CHOICES);
  });

  it('falls back to DB choices for legacy sessions that have no stored choices', async () => {
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 30 },
      startedAt: new Date(),
      questions: [
        // Legacy entry: no `choices` field
        { questionId: qId, orderIndex: 0, userAnswer: null },
      ],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([makeQuestionDoc(qId)]),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const q = (res.body as any).data.questions[0];
    expect(q.choices).toEqual(DB_CHOICES);
  });
  it('never exposes correctAnswer or rationale to the client', async () => {
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 30 },
      startedAt: new Date(),
      questions: [{ questionId: qId, orderIndex: 0, userAnswer: null, choices: SESSION_CHOICES }],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        // Simulate DB correctly stripping correctAnswer & rationale via projection
        toArray: vi.fn().mockResolvedValue([makeQuestionDoc(qId)]),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    // Verify DB query excluded correctAnswer and rationale
    const projectCall = questionsColl.find.mock.results[0]?.value.project.mock.calls[0]?.[0];
    expect(projectCall?.correctAnswer).toBe(0);
    expect(projectCall?.rationale).toBe(0);

    const q = (res.body as any).data.questions[0];
    expect(q.correctAnswer).toBeUndefined();
    expect(q.rationale).toBeUndefined();
  });

  it('returns correct pagination metadata', async () => {
    const qIds = Array.from({ length: 7 }, () => new ObjectId());
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 60 },
      startedAt: new Date(),
      questions: qIds.map((id, i) => ({ questionId: id, orderIndex: i, userAnswer: null })),
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    // Only the first-page slice of 3 questions needs docs
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue(qIds.slice(0, 3).map((id) => makeQuestionDoc(id))),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET', query: { page: '1', limit: '3' } });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const data = (res.body as any).data;
    expect(data.currentPage).toBe(1);
    expect(data.totalPages).toBe(3); // ceil(7/3) = 3
    expect(data.totalQuestions).toBe(7);
    expect(data.questions).toHaveLength(3);
  });
  it('includes passage data when question has a passageId', async () => {
    const passageId = new ObjectId();
    const questionWithPassage = {
      ...makeQuestionDoc(qId),
      passageId,
    };

    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 30 },
      startedAt: new Date(),
      questions: [{ questionId: qId, orderIndex: 0, userAnswer: null }],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([questionWithPassage]),
      }),
    });
    const passageDoc = {
      _id: passageId,
      title: 'The Water Cycle',
      content: 'Water evaporates...',
      source: 'Textbook',
      subjectArea: 'Science',
    };
    const passagesColl = makeCollection({
      find: vi.fn().mockReturnValue(makeCursor([passageDoc])),
    });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    const q = (res.body as any).data.questions[0];
    expect(q.passage).not.toBeNull();
    expect(q.passage.title).toBe('The Water Cycle');
    expect(q.passageId).toBe(passageId.toString());
  });

  it('surfaces per-subject time limits from the session config', async () => {
    const subjectTimeLimits = {
      'Language Proficiency': 45,
      Mathematics: 60,
      Science: 50,
      'Reading Comprehension': 25,
    };
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 180, subjectTimeLimits },
      startedAt: new Date(),
      questions: [{ questionId: qId, orderIndex: 0, userAnswer: null, choices: SESSION_CHOICES }],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([makeQuestionDoc(qId)]),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.session.subjectTimeLimits).toEqual(subjectTimeLimits);
  });
  it('returns null per-subject time limits for legacy sessions without them', async () => {
    const session = {
      _id: sessionOid,
      status: 'in_progress',
      config: { timeLimit: 30 },
      startedAt: new Date(),
      questions: [{ questionId: qId, orderIndex: 0, userAnswer: null, choices: SESSION_CHOICES }],
    };

    const sessionsColl = makeCollection({ findOne: vi.fn().mockResolvedValue(session) });
    const questionsColl = makeCollection({
      find: vi.fn().mockReturnValue({
        project: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValue([makeQuestionDoc(qId)]),
      }),
    });
    const passagesColl = makeCollection({ find: vi.fn().mockReturnValue(makeCursor([])) });
    const db = makeMockDb({ exam_sessions: sessionsColl, questions: questionsColl, passages: passagesColl });
    mockRequireSession.mockResolvedValue({ db: db as any, sessionOid, userOid });

    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();

    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect((res.body as any).data.session.subjectTimeLimits).toBeNull();
  });
});
