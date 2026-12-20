import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { getDb } from '../../src/db.js';
import * as bcrypt from '@node-rs/bcrypt';
import { signTokenWithSession } from '../../src/security/sessions.js';
import { updateDailyStreak } from '../../src/gamification.js';
import handler from '../../functions/auth/login.js';

vi.mock('../../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../../src/security/middleware.js', () => ({ withSecurity: () => (handler: unknown) => handler }));
vi.mock('@node-rs/bcrypt', () => ({ verify: vi.fn() }));
vi.mock('../../src/security/sessions.js', () => ({ signTokenWithSession: vi.fn() }));
vi.mock('../../src/security/requestContext.js', () => ({ extractClientIp: vi.fn().mockReturnValue('127.0.0.1') }));
vi.mock('../../src/activityLog.js', () => ({ logActivity: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../../src/email.js', () => ({ sendAccountLockedEmail: vi.fn() }));
vi.mock('../../src/gamification.js', () => ({
  awardXp: vi.fn(),
  updateDailyStreak: vi.fn(),
}));
vi.mock('../../src/achievements.js', () => ({ evaluateAchievements: vi.fn() }));
vi.mock('../../src/subscription.js', () => ({
  isPremiumActive: vi.fn().mockReturnValue(false),
  normalizeSubscription: vi.fn().mockReturnValue({}),
}));
vi.mock('../../src/help.js', () => ({
  normalizeContextualPage: vi.fn().mockReturnValue('/dashboard'),
  checkOnboardingTriggers: vi.fn().mockReturnValue(null),
  normalizeUserHelp: vi.fn().mockReturnValue({ helpPreferences: { showOnboarding: false } }),
}));

const mockGetDb = vi.mocked(getDb);
const mockBcryptVerify = vi.mocked(bcrypt.verify);
const mockSignTokenWithSession = vi.mocked(signTokenWithSession);
const mockUpdateDailyStreak = vi.mocked(updateDailyStreak);

/** Build a minimal active, verified user document. */
function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    _id: { toString: () => 'user-1' },
    email: 'tester@example.com',
    firstName: 'Test',
    lastName: 'User',
    isActive: true,
    isVerified: true,
    role: 'reviwee',
    auth: { passwordHash: '$2b$12$hashedpassword' },
    security: { loginAttempts: { count: 0, lockedUntil: null } },
    loginCount: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}
beforeEach(() => {
  vi.clearAllMocks();
  mockSignTokenWithSession.mockResolvedValue({ token: 'signed-jwt-token' } as any);
  mockUpdateDailyStreak.mockResolvedValue({ info: {}, firstOfDay: false } as any);
});
// — Method guard —

it('returns 405 for non-POST requests', async () => {
  const req = makeMockRequest({ method: 'GET' });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(405);
  expect((res.body as any).success).toBe(false);
});

// — Input validation —

it('returns 400 when email is missing', async () => {
  const req = makeMockRequest({ method: 'POST', body: { password: 'pass' } });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(400);
  expect((res.body as any).error).toMatch(/email and password are required/i);
});

it('returns 400 when password is missing', async () => {
  const req = makeMockRequest({ method: 'POST', body: { email: 'a@b.com' } });
  const res = makeMockResponse();
  await handler(req, res);
  expect(res.statusCode).toBe(400);
  expect((res.body as any).error).toMatch(/email and password are required/i);
});

// — User lookup failures —

it('returns 401 when user does not exist', async () => {
  const users = makeCollection({ findOne: vi.fn().mockResolvedValue(null) });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'ghost@x.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(401);
  expect((res.body as any).error).toMatch(/invalid credentials/i);
});

it('returns 403 when account is deactivated', async () => {
  const users = makeCollection({ findOne: vi.fn().mockResolvedValue(makeUser({ isActive: false })) });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(403);
  expect((res.body as any).error).toMatch(/deactivated/i);
});

it('returns 403 when account is not email-verified', async () => {
  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(makeUser({ isVerified: false })),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(403);
  expect((res.body as any).error).toMatch(/verify your email/i);
});

// — Account lockout —

it('returns 423 for a soft-locked account', async () => {
  const futureDate = new Date(Date.now() + 10 * 60 * 1000); // 10 min from now
  const lockedUser = makeUser({
    security: { loginAttempts: { count: 5, lockedUntil: futureDate } },
  });
  const users = makeCollection({ findOne: vi.fn().mockResolvedValue(lockedUser) });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(423);
  expect((res.body as any).error).toMatch(/too many failed attempts/i);
});

it('returns 423 with recovery message for a hard-locked account', async () => {
  const hardLockedDate = new Date('9999-12-31T00:00:00Z');
  const lockedUser = makeUser({
    security: { loginAttempts: { count: 20, lockedUntil: hardLockedDate } },
  });
  const users = makeCollection({ findOne: vi.fn().mockResolvedValue(lockedUser) });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(423);
  expect((res.body as any).error).toMatch(/account recovery/i);
});
// — Password hash edge cases →

it('returns 401 when user has no password hash stored', async () => {
  const noHashUser = makeUser({ auth: {}, passwordHash: undefined });
  const users = makeCollection({ findOne: vi.fn().mockResolvedValue(noHashUser) });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

  const req = makeMockRequest({
    method: 'POST', body: { email: 'tester@example.com', password: 'pw' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(401);
  expect((res.body as any).error).toMatch(/no password set/i);
});

// — Wrong password →

it('returns 401 and increments failed attempt count on wrong password', async () => {
  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(makeUser()),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);
  mockBcryptVerify.mockResolvedValue(false as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'wrongpass' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(401);
  expect((res.body as any).error).toMatch(/invalid credentials/i);
  expect(users.updateOne).toHaveBeenCalledTimes(1);
  const updateArg = (users.updateOne as any).mock.calls[0][1];
  expect(updateArg.$set['security.loginAttempts.count']).toBe(1);
});

it('returns lock message when wrong password pushes count to soft threshold', async () => {
  // prevCount = 4, nextCount = 5 = softThreshold → lockedUntil is set
  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(makeUser({ security: { loginAttempts: { count: 4, lockedUntil: null } } })),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);
  mockBcryptVerify.mockResolvedValue(false as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'wrongpass' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(401);
  expect((res.body as any).error).toMatch(/account temporarily locked/i);
  const updateArg = (users.updateOne as any).mock.calls[0][1];
  expect(updateArg.$set['security.loginAttempts.lockedUntil']).not.toBeNull();
});

// — Successful login →

it('returns 200 with token and user on valid credentials', async () => {
  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(makeUser()),
    updateOne: vi.fn().mockResolvedValue({ matchedCount: 1, modifiedCount: 1 }),
  });
  mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);
  mockBcryptVerify.mockResolvedValue(true as any);

  const req = makeMockRequest({ method: 'POST', body: { email: 'tester@example.com', password: 'correctpass' } });
  const res = makeMockResponse();
  await handler(req, res);

  expect(res.statusCode).toBe(200);
  const body = res.body as any;
  expect(body.success).toBe(true);
  expect(body.data.token).toBe('signed-jwt-token');
  expect(body.data.user.email).toBe('tester@example.com');
  expect(body.data.user.isActive).toBe(true);
});
