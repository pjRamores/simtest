import { vi } from 'vitest';

 /** A minimal mock for a MongoDB cursor supporting chained methods. */
export function makeCursor<T>(data: T[] = []) {
  return {
    sort: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue(data),
  };
}

/** A minimal mock for a MongoDB collection. */
export function makeCollection(
  overrides: Partial<{
    find: ReturnType<typeof vi.fn>;
    aggregate: ReturnType< typeof vi.fn>;
    findOne: ReturnType< typeof vi.fn>;
    insertOne: ReturnType< typeof vi.fn>;
    updateOne: ReturnType< typeof vi.fn>;
    bulkWrite: ReturnType< typeof vi.fn>;
  }> = {},
) {
  return {
    find: vi.fn().mockReturnValue(makeCursor()),
    aggregate: vi.fn().mockReturnValue(makeCursor()),
    findOne: vi.fn().mockResolvedValue(null),
    insertOne: vi.fn().mockResolvedValue({ insertedId: 'mock-insert-id' }),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
    bulkWrite: vi.fn().mockResolvedValue({ modifiedCount: 0 }),
    ...overrides,
  };
}

/** A minimal mock for a MongoDB Db that dispatches to named collections. */
export function makeMockDb(collections: Record<string, ReturnType<typeof makeCollection>> = {}) {
  const fallback = makeCollection();
  return {
    collection: vi.fn((name: string) => collections[name] ?? fallback),
  };
}
