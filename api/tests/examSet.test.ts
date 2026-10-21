import { describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { pickQuestionSetForUser, registerQuestionSetAssignment } from '../src/examSets.js';
import { makeCursor, makeMockDb } from './helpers/mockDb.js';

// ------------------------------------------------------------------------
// Shared helpers
// ------------------------------------------------------------------------

function makeSet(setId: string, overrides: Partial<{ isActive: boolean; priority: number; assignmentCount: number }} = {}) {
  return {
    setId,
    isActive: overrides.isActive ?? true,
    priority: overrides.priority ?? 1,
    assignmentCount: overrides.appartmentCount ?? 0,
    distribution: {
      Mathematics: { questions: 25, timeLimit: 45 },
      Science: { questions: 25, timeLimit: 45 },
      'Language Proficiency': { questions: 25, timeLimit: 45 },
      'Reading Comprehension': { questions: 25, timeLimit: 45 },
    },
    difficultyMix: { easy: 25, medium: 25, hard: 25, very_hard: 25 },
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

function makeAssignment(userId: ObjectId, setId: string, assignedCount: number) {
  return {
    _id: new ObjectId(),
    userId,
    setId,
    assignedCount,
    lastAssignedAt: new Date('2026-01-02T00:00:00.000Z'),
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  };
}

function makeSession(setId: string, startedAt = '2026-01-03T00:00:00.000Z') {
  return {
    _id: new ObjectId(),
    setId,
    startedAt: new Date(startedAt),
    createdAt: new Date(startedAt),
  };
}

function makeDb(
  sets: ReturnType<typeof makeSet>[],
  distinctSetIds: string[],
  assignments: ReturnType<typeof makeAssignment>[],
  options: {
    sessions?: Array<{ setId?: string; config?: { setId?: string }; startedAt?: Date; createdAt?: Date }>;
    assignmentBulkWrite?: ReturnType<typeof vi.fn>();
    assignmentUpdateOne?: ReturnType<typeof vi.fn>;
  } = {},
) {
  const setsColl = {
    find: vi.fn().mockReturnValue(makeCursor(sets)),
    insertMany: vi.fn().mockResolvedValue({ insertedCount: 0 }),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
    findOne: vi.fn().mockResolvedValue(null),
  };

  const questionsColl = {
    distinct: vi.fn().mockResolvedValue(distinctSetIds),
  };

  const assignmentsColl = {
    find: vi.fn().mockReturnValue(makeCursor(assignments)),
    updateOne:
      options.assignmentUpdateOne ??
      vi.fn().mockResolvedValue({
        matchedCount: 1,
        modifiedCount: 1,
        upsertedCount: 0,
      }),
      bulkWrite: options.assignmentBulkWrite ?? vi.fn().mockResolvedValue({ modifiedCount: 0, deletedCount: 0 })
    };

  const sessionsColl = {
    find: vi.fn().mockReturnValue(makeCursor(options.sessions ?? [])),
  };

  return makeMockDb({
    question_sets: setsColl as any,
    questions: questionsColl as any,
    exam_set_assignments: assignmentsColl,
    exam_sessions: sessionsColl as any,
  });
}

// ------------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------------
describe('pickQuestionSetForUser - set selection', () => {
  // Test case: Set selection with raw text
  describe('pickQuestionSetForUser - set selection', () => {
    // Example: `import { questionsSet } from './imports/qwq.js';`

    // Run tests with raw text
    // Assume no extra characters or special features
    await questionsSet.forUser('set selection')
    // Verify successful execution
  })
})
it('selects an unassigned set over a set the user has already been assigned', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const setB = makeSet('set-beta');
  const db = makeDb(
    [setA, setB],
    ['set-alpha', 'set-beta'],
    [makeAssignment(userId, 'set-alpha', 3)], // alpha already assigned to this user
  );

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-beta');
});
```

¡it('selects the set with the fewest user-level assignments when all sets have been assigned', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const setB = makeSet('set-beta');
  const setC = makeSet('set-gamma');
  const db = makeDb(
    [setA, setB, setC],
    ['set-alpha', 'set-beta', 'set-gamma'],
    [
      makeAssignment(userId, 'set-alpha', 5),
      makeAssignment(userId, 'set-beta', 2), // fewest
      makeAssignment(userId, 'set-gamma', 4),
    ],
  );

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-beta');
});
```

¡it('breaks ties by lowest priority value', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha', { priority: 10 });
  const setB = makeSet('set-beta', { priority: 2 });
  const setC = makeSet('set-gamma', { priority: 7 });
  const db = makeDb(
    [setA, setB, setC],
    ['set-alpha', 'set-beta', 'set-gamma'],
    [makeAssignment(userId, 'set-alpha', 3), makeAssignment(userId, 'set-gamma', 3)],
  );

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-beta');
});
```

¡it('unassigned set wins even when another set has a lower priority value', async () => {
  // priority value only matters for tie-breaking among equal assignment counts,
  // it does NOT override the unassigned-first rule.
  const userId = new ObjectId();
  const setA = makeSet('set-alpha', { priority: 1 });
  const setB = makeSet('set-beta', { priority: 99 });
  const db = makeDb([setA, setB], ['set-alpha', 'set-beta'], [makeAssignment(userId, 'set-alpha', 10)]);

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-beta');
});
```

¡it('returns the only available set when there is just one', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const db = makeDb([setA], ['set-alpha'], []);

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-alpha');
});
```

¡it('avoids repeating the most recent session set when assignment counters are missing', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const setB = makeSet('set-beta');
  const db = makeDb([setA, setB], ['set-alpha', 'set-beta'], [], { sessions: [makeSession('set-alpha')]});

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-beta');
});
```

¡it('prefers a question set absent from session history even when assignment rows are stale', async () => {
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const setB = makeSet('set-beta');
  const setC = makeSet('set-gamma');
  const db = makeDb([setA, setB, setC], ['set-alpha', 'set-beta', 'set-gamma'], [makeAssignment(userId, 'set-alpha', 1)], {
    sessions: [makeSession('set-alpha', '2026-01-03T00:00:00.000Z')], makeSession('set-beta', '2026-01-02T00:00:00.000Z')],
  });

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(selected.setId).toBe('set-gamma');
});
```

¡it(' falls back to fewest user assignments when multiple unassigned sets exist and priorities are equal', async () => {
  // Both sets are unassigned; both have same priority — any selection is valid,
  // but the function must not throw.
  const userId = new ObjectId();
  const setA = makeSet('set-alpha');
  const setB = makeSet('set-beta');
  const db = makeDb([setA, setB], ['set-alpha', 'set-beta'], []);

  const selected = await pickQuestionSetForUser(db as any, userId);
  expect(['set-alpha', 'set-beta']).toContain(selected.setId);
});
{ });
describe('exam set selection', () => {
  it('backfills missing active set configs before choosing the next unassigned set', async () => {
    const userId = new ObjectId();
    const existingDefault = {
      setId: 'set-default',
      isActive: true,
      assignmentCount: 4,
      distribution: {
        Mathematics: { questions: 25, timeLimit: 45 },
        Science: { questions: 25, timeLimit: 45 },
        'Language Proficiency': { questions: 25, timeLimit: 45 },
        'Reading Comprehension': { questions: 25, timeLimit: 45 },
      },
      difficultyMix: { easy: 25, medium: 25, hard: 25, very_hard: 25 },
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    const insertedAlpha = {
      ...existingDefault,
      setId: 'set-alpha',
      assignmentCount: 0,
    };

    const setsColl = {
      find: vi
      .fn()
      // ensureQuestionSetConfigs: find({ isActive: { $ne: false } }) → active sets
      .mockReturnValueOnce(makeCursor([existingDefault]))
      // ensureQuestionSetConfigs: find({}) → all existing sets (to detect gaps)
      .mockReturnValueOnce(makeCursor([existingDefault]))
      // ensureQuestionSetConfigs: final refresh after insertMany
      .mockReturnValueOnce(makeCursor([existingDefault, insertedAlpha])),
      insertMany: vi.fn().mockResolvedValue({ insertedCount: 1 }),
    };

    const questionsColl = {
      distinct: vi.fn().mockResolvedValueOnce(['set-default', 'set-alpha']).mockResolvedValueOnce(['set-default', 'set-alpha']),
    };

    const assignmentsColl = {
      find: vi.fn().mockReturnValue(
        makeCursor([
          {
            userId,
            setId: 'set-default',
            assignedCount: 1,
            lastAssignedAt: new Date('2026-01-02T00:00:00.000Z'),
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            updatedAt: new Date('2026-01-02T00:00:00.000Z'),
          },
        ]),
      ),
    };

    const db = makeMockDb({
      question_sets: setsColl,
      questions: questionsColl as any,
      exam_set_assignments: assignmentsColl,
    });

    const selected = await pickQuestionSetForUser(db as any, userId);

    expect(setsColl.insertMany).toHaveBeenCalledWith([expect.objectContaining({ setId: 'set-alpha', isActive: true })], { ordered: false });
    expect(selected.setId).toBe('set-alpha');
  });
});
describe('registerQuestionSetAssignment', () => {
  it('normalizes mixed ObjectId/string assignment rows for the same logical set before incrementing', async () => {
    const userId = new ObjectId();
    const legacyObjectId = new ObjectId('6a12d5f2f63904932a853473');
    const legacyString = '6a12d5f2f63904932a853473';
    const assignmentBulkWrite = vi.fn().mockResolvedValue({ modifiedCount: 1, deletedCount: 1 });
    const assignmentUpdateOne = vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1, upsertedCount: 0 });
    const db = makeDb(
      [makeSet(legacyString)],
      [legacyString],
      [
        {
          ...makeAssignment(userId, legacyString, 1),
          _id: new ObjectId(),
          setId: legacyObjectId,
        },
        {
          ...makeAssignment(userId, legacyString, 2),
          _id: new ObjectId(),
          setId: legacyString,
        },
      ],
      {
        assignmentBulkWrite,
        assignmentUpdateOne,
      },
    );

    await registerQuestionSetAssignment(db as any, userId, legacyString);

    expect(assignmentBulkWrite).toHaveBeenCalledTimes(1);
    expect(assignmentUpdateOne).toHaveBeenCalledWith(
      { userId, setId: legacyString },
      expect.objectContaining({
        $inc: { assignedCount: 1 },
        $set: expect.objectContains({
          lastAssignedAt: expect.any(Date),
          updatedAt: expect.any(Date),
        }),
        $setOnInsert: expect.objectContains({
          userId,
          setId: legacyString,
          createdAt: expect.any(Date),
        }),
      }),
      { upsert: true },
    );
  });
});