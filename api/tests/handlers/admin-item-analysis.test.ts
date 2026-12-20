import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '../../src/auth.js';
import { getExamDbForRequest } from '../../src/examRequest.js';
import handler from '../../functions/admin/item-analysis.js';
import { makeCollection, makeCursor, makeMockDb } from '../helpers/mockDb.js';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';

vi.mock('../../src/auth.js', () => ({ requireAdmin: vi.fn() }));
vi.mock('../../src/examRequest.js', () => ({ getExamDbForRequest: vi.fn() }));

const mockRequireAdmin = vi.mocked(requireAdmin);
const mockGetExamDb = vi.mocked(getExamDbForRequest);

describe('admin item analysis handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({ _id: new ObjectId(), role: 'admin' } as never);
  });

  it('requires an admin', async () => {
    mockRequireAdmin.mockResolvedValue(null);
    const res = makeMockResponse();
    await handler(makeMockRequest(), res);
    expect(mockGetExamDb).not.toHaveBeenCalled();
  });

  it('rejects invalid filters', async () => {
    const res = makeMockResponse();
    await handler(makeMockRequest({ query: { period: 'decade' } }), res);
    expect(res.statusCode).toBe(400);
    expect(mockGetExamDb).not.toHaveBeenCalled();
  });

  it('excludes unversioned legacy entries', async () => {
    const questionId = new ObjectId();
    const sessions = makeCollection({
      find: vi.fn().mockReturnValue(
        makeCursor([
          {
            score: { correct: 1, total: 2 },
            questions: [response(questionId, 2, true, 'A'), { ...response(questionId, 2, false, 'B'), questionVersion: undefined }],
          },
        ]),
      ),
    });
    const questions = makeCollection({
      find: vi.fn().mockReturnValue(makeCursor([question(questionId, 2)])),
    });
    mockGetExamDb.mockResolvedValue(makeMockDb({ exam_sessions: sessions, questions }) as never);

    const res = makeMockResponse();
    await handler(makeMockRequest(), res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { data: { summary: { versionedResponses: number }; items: Array<{ exposures: number; questionVersion: number }> } };
    expect(body.data.summary.versionedResponses).toBe(1);
    expect(body.data.items[0]).toMatchObject({ exposures: 1, questionVersion: 2 });
  });

  it('filters rows by computed warning', async () => {
    const hardQuestionId = new ObjectId();
    const easyQuestionId = new ObjectId();
    const questionsInSession = [
      ...Array.from({ length: 30 }, () => response(hardQuestionId, 1, false, 'B')),
      ...Array.from({ length: 30 }, () => response(easyQuestionId, 1, true, 'A')),
    ];
    const sessions = makeCollection({
      find: vi.fn().mockReturnValue(
        makeCursor([
          {
            score: { correct: 30, total: 60 },
            questions: questionsInSession,
          },
        ]),
      ),
    });
    const questions = makeCollection({
      find: vi.fn().mockReturnValue(makeCursor([question(hardQuestionId, 1, 'Hard item'), question(easyQuestionId, 1, 'Easy item')]))
    });
    mockGetExamDb.mockResolvedValue(makeMockDb({ exam_sessions: sessions, questions }) as never);

    const res = makeMockResponse();
    await handler(makeMockRequest({ query: { warning: 'too_hard' } }), res);

    const body = res.body as { data: { total: number; items: Array<{ preview: string }> } };
    expect(body.data.total).toBe(1);
    expect(body.data.items[0].preview).toBe('Hard item');
  });
});
function response(questionId: ObjectId, questionVersion: number, isCorrect: boolean, userAnswer: string) {
  return {
    questionId,
    questionVersion,
    userAnswer,
    isCorrect,
    timeSpent: 20,
    type: 'multiple_choice',
    choices: [
      { label: 'A', text: 'Correct' },
      { label: 'B', text: 'Wrong' },
    ],
    correctAnswer: 'A',
  };
}

function question(questionId: ObjectId, version: number, questionText = 'Question') {
  return {
    _id: questionId,
    version,
    questionText,
    subjectArea: 'Science',
    subtopic: 'Biology',
    difficulty: 'medium',
    type: 'multiple_choice',
    setId: null,
  };
}
