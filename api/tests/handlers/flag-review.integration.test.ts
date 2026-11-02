import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongoose';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { requireUser } from '../../src/auth.js';
import { getDb } from '../../src/db.js';
import { logActivity } from '../../src/activityLog.js';
import { requireSessionAccess } from '../../src/examHelpers.js';
import flagHandler from '../../functions/exam/flag.js';
import reviewHandler from '../../functions/exam/review.js';

vi.mock('../../src/auth.js', () => ({ requireUser: vi.fn() }));
vi.mock('../../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../../src/examRequest.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examRequest.js')>();
  const dbModule = await import('../../src/db.js');
  return { ...actual, getExamDbForRequest: (_req: any) => (dbModule.getDb as any)() };
});

vi.mock('../../src/activityLog.js', () => ({ logActivity: vi.fn() }));
vi.mock('../../src/examHelpers.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/examHelpers.js')>();
  return { ...actual, requireSessionAccess: vi.fn() };
});

const mockRequireUser = vi.mocked(requireUser);
const mockGetDb = vi.mocked(getDb);
const mockLogActivity = vi.mocked(logActivity);
const rawRequireSessionAccess = vi.mocked(requireSessionAccess);
const mockRequireSessionAccess = {
  mockResolvedValue: (v: any) => rawRequireSessionAccess.mockResolvedValue(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
  mockResolvedValueOnce: (v: any) => rawRequireSessionAccess.mockResolvedValueOnce(v && v.db ? { examDb: v.db, coreDb: v.db, ...v } : v),
};
describe('exam flag + review integration', () => {
  const userOid = new ObjectId();
  const sessionOid = new ObjectId();
  const questionOid = new ObjectId();

  beforeEach(() => {
    vi.clearAllMocks();
  });
  it('keeps exam marker and report status distinct in review', async () => {
    const flags: Array<{ _id: ObjectId; questionId: ObjectId; userId: ObjectId; reason: string }> = [];

    // Example logic for processing review results
    flags.push({ _id: new ObjectId(), questionId: new ObjectId(), userId: new ObjectId(), reason: 'string' });
  });
  const questionsColl = {
    findOne: vi.fn().mockResolvedValue({ _id: questionOid }),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
    find: vi.fn().mockReturnValue({
      toArray: vi.fn().mockResolvedValue([
        {
          _id: questionOid,
          subjectArea: 'Science',
          subtopic: 'Biology',
          difficulty: 'medium',
          type: 'multiple_choice',
          passageId: null,
          questionText: 'What is H2O?',
          choices: [
            { label: 'A', text: 'Helium' },
            { label: 'B', text: 'Water' },
            { label: 'C', text: 'Hydrogen' },
            { label: 'D', text: 'Oxygen' },
          ],
          correctAnswer: 'B',
          rationale: 'H2O is water.',
          tags: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ]),
    }),
  };

  const questionFlagsColl = {
    insertOne: vi.fn().mockImplementation(async (doc: { questionId: ObjectId; userId: ObjectId; reason: string }) => {
      const inserted = {
        _id: new ObjectId(),
        questionId: doc.questionId,
        userId: doc.userId,
        reason: doc.reason,
      };
      flags.push(inserted);
      return { insertedId: inserted._id };
    }),
  };

  const examSessionsColl = {
    findOne: vi.fn().mockResolvedValue({
      _id: sessionOid,
      userId: userOid,
      status: 'completed',
      config: { timeLimit: 30 },
      score: { total: 1, correct: 0, incorrect: 1, unanswered: 0, percentage: 0, bySubject: {} },
      startedAt: new Date(),
      completedAt: new Date(),
      questions: [
        {
          questionId: questionOid,
          orderIndex: 0,
          userAnswer: 'A',
          isCorrect: false,
          flagged: true,
          timeSpent: 20,
        },
      ],
    }),
  };

  const passagesColl = {
    find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }),
  };

  const db = {
    collection: vi.fn((name: string) => {
      if (name === 'questions') return questionsColl;
      if (name === 'question_flags') return questionFlagsColl;
      if (name === 'exam_sessions') return examSessionsColl;
      if (name === 'passages') return passagesColl;
      throw new Error(`Unexpected collection: ${name}`);
    }),
  };

  mockRequireUser.mockResolvedValue({
    _id: userOid,
    email: 'user@example.com',
    role: 'reviewee',
  } as any);
  mockGetDb.mockResolvedValue(db as any);
  mockLogActivity.mockResolvedValue(undefined as never);
  mockRequireSessionAccess.mockResolvedValue({ db: db as any, sessionOid, userOid } as any);
  // Step 1: Flag handler writes to question_flags (admin content report)
  const flagReq = makeMockRequest({
    method: 'POST',
    query: { questionId: questionOid.toString() },
    body: { reason: 'other', comment: 'Needs review' },
  });
  const flagRes = makeMockResponse();

  await flagHandler(flagReq, flagRes);

  expect(flagRes.statusCode).toBe(201);
  expect(questionFlagsColl.insertOne).toHaveBeenCalledTimes(1);
  expect(questionsColl.updateOne).toHaveBeenCalledWith({ _id: questionOid }, { $inc: { flagCount: 1 } });

  // Step 2: Review handler returns isFlagged from session entry,
  // isReported is always false (report state is client-side only)
  const reviewReq = makeMockRequest({ method: 'GET' });
  const reviewRes = makeMockResponse();

  await reviewHandler(reviewReq, reviewRes);

  expect(reviewRes.statusCode).toBe(200);
  const reviewQuestion = (reviewRes.body as any).data.questions[0];
  expect(reviewQuestion._id).toBe(questionOid.toString());
  expect(reviewQuestion.isFlagged).toBe(true);
  expect(reviewQuestion.isReported).toBe(false);
});
it('rejects invalid flag reason and does not create question_flags row', async () => {
  const questionFlagsColl = {
    insertOne: vi.fn(),
    find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }),
  };

  const db = {
    collection: vi.fn((name: string) => {
      if (name === 'questions') return { findOne: vi.fn().mockResolvedValue({ _id: questionOid }) };
      if (name === 'question_flags') return questionFlagsColl;
      if (name === 'exam_sessions') {
        return {
          findOne: vi.fn().mockResolvedValue({
            _id: sessionOid,
            userId: userOid,
            status: 'completed',
            questions: [
              {
                questionId: questionOid,
                orderIndex: 0,
                userAnswer: null,
                isCorrect: false,
                timeSpent: 0,
              },
            ],
          }),
        };
      }
      if (name === 'passages') return { find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }) };
      if (name === 'questions') return { find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }) };
      return { find: vi.fn().mockReturnValue({ toArray: vi.fn().mockResolvedValue([]) }) };
    }),
  };

  mockRequireUser.mockResolvedValue({ _id: userOid, email: 'u@example.com', role: 'reviewee' } as any);
  mockGetDb.mockResolvedValue(db as any);

  const flagReq = makeMockRequest({
    method: 'POST',
    query: { questionId: questionOid.toString() },
    body: { reason: 'Flagged during exam' },
  });
  const flagRes = makeMockResponse();

  await flagHandler(flagReq, flagRes);

  expect(flagRes.statusCode).toBe(400);
  expect((flagRes.body as any).error).toMatch(/invalid reason/i);
  expect(questionFlagsColl.insertOne).not.toHaveBeenCalled();
});
