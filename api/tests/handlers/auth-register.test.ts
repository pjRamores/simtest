import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeMockRequest, makeMockResponse } from '../helpers/mockReqRes.js';
import { makeCollection, makeMockDb } from '../helpers/mockDb.js';
import { getDb } from '../../src/db.js';
import { sendVerificationEmail } from '../../src/email.js';
import { logActivity } from '../../src/activityLog.js';
import { getPlatformSettings } from '../../src/platformSettings.js';
import handler from '../../functions/auth/register.js';

vi.mock('../../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../../src/security/middleware.js', () => ({ withSecurity: () => (handler: unknown) => handler }));
vi.mock('../../src/email.js', () => ({ sendVerificationEmail: vi.fn() }));
vi.mock('../../src/activityLog.js', () => ({ logActivity: vi.fn() }));
vi.mock('../../src/platformSettings.js', () => ({ getPlatformSettings: vi.fn() }));

const mockGetDb = vi.mocked(getDb);
const mockSendVerificationEmail = vi.mocked(sendVerificationEmail);
const mockLogActivity = vi.mocked(logActivity);
const mockGetPlatformSettings = vi.mocked(getPlatformSettings);
beforeEach(() => {
  vi.clearAllMocks();
  mockGetPlatformSettings.mockResolvedValue({
    registration: {
      isOpen: true,
      allowEmailSignup: true,
      requireEmailVerification: true,
    },
  } as any);
});

it('continues registration when verification email send fails', async () => {
  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(null),
    insertOne: vi.fn().mockResolvedValue({ insertedId: 'u1' }),
  });
  const db = makeMockDb({ users });
  mockGetDb.mockResolvedValue(db as any);
  mockSendVerificationEmail.mockRejectedValue(new Error('smtp timeout'));

  const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

  const req = makeMockRequest({
    method: 'POST',
    body: {
      firstName: 'Edge',
      lastName: 'Case',
      email: 'edge.case@example.com',
      password: 'Test1234!Secure',
      confirmPassword: 'Test1234!Secure',
    },
  });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(201);
  expect((res.body as any).success).toBe(true);
  expect(mockSendVerificationEmail).toHaveBeenCalledTimes(1);
  expect(users.insertOne).toHaveBeenCalledTimes(1);
  expect(mockLogActivity).toHaveBeenCalledTimes(1);
  expect(warnSpy).toHaveBeenCalled();

  warnSpy.mockRestore();
});

it('does not send verification email when email verification is disabled', async () => {
  mockGetPlatformSettings.mockResolvedValue({
    registration: {
      isOpen: true,
      allowEmailSignup: true,
      requireEmailVerification: false,
    },
  } as any);

  const users = makeCollection({
    findOne: vi.fn().mockResolvedValue(null),
    insertOne: vi.fn().mockResolvedValue({ insertedId: 'u2' }),
  });
  const db = makeMockDb({ users });
  mockGetDb.mockResolvedValue(db as any);

  const req = makeMockRequest({
    method: 'POST',
    body: {
      firstName: 'No',
      lastName: 'Verify',
      email: 'no.verify@example.com',
      password: 'Test1234!Secure',
      confirmPassword: 'Test1234!Secure',
    },
  });
  const res = makeMockResponse();

  await handler(req, res);

  expect(res.statusCode).toBe(201);
  expect((res.body as any).success).toBe(true);
  expect(mockSendVerificationEmail).not.toHaveBeenCalled();

  const insertedUser = (users.insertOne as any).mock.calls[0][0];
  expect(insertedUser.isVerified).toBe(true);
  expect(insertedUser.verificationToken).toBeUndefined();
});

describe('POST /auth/register handler - validation guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPlatformSettings.mockResolvedValue({
      registration: {
        isOpen: true,
        allowEmailSignup: true,
        requireEmailVerification: true,
      },
    } as any);
  });

  it('returns 405 for non-POST requests', async () => {
    const req = makeMockRequest({ method: 'GET' });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(405);
    expect((res.body as any).success).toBe(false);
  });

  it('returns 400 when required fields are missing', async () => {
    const req = makeMockRequest({
      method: 'POST',
      body: { email: 'a@b.com', password: 'Test1234!Secure' },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/all fields are required/i);
  });

  it('returns 400 for an invalid email format', async () => {
    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'not-an-email',
        password: 'Test1234!Secure',
        confirmPassword: 'Test1234!Secure',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/invalid email format/i);
  });

  it('returns 400 for a weak password', async () => {
    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'valid@example.com',
        password: 'weak',
        confirmPassword: 'weak',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/password requirements not met/i);
  });

  it('returns 400 when passwords do not match', async () => {
    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'valid@example.com',
        password: 'Test1234!Secure',
        confirmPassword: 'Test1234!Different',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(400);
    expect((res.body as any).error).toMatch(/passwords do not match/i);
  });

  it('returns 403 when registration is closed', async () => {
    mockGetPlatformSettings.mockResolvedValue({
      registration: { isOpen: false, allowEmailSignup: true, requireEmailVerification: true },
    } as any);
    const users = makeCollection({ findOne: vi.fn().mockResolvedValue(null) });
    mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'valid@example.com',
        password: 'Test1234!Secure',
        confirmPassword: 'Test1234!Secure',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(403);
    expect((res.body as any).error).toMatch(/registrations are temporarily disabled/i);
  });

  it('returns 403 when email sign-up is disabled', async () => {
    mockGetPlatformSettings.mockResolvedValue({
      registration: { isOpen: true, allowEmailSignup: false, requireEmailVerification: true },
    } as any);
    const users = makeCollection({ findOne: vi.fn().mockResolvedValue(null) });
    mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'valid@example.com',
        password: 'Test1234!Secure',
        confirmPassword: 'Test1234!Secure',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(403);
    expect((res.body as any).error).toMatch(/email sign-up is disabled/i);
  });

  it('returns 409 when email is already registered', async () => {
    const users = makeCollection({
      findOne: vi.fn().mockResolvedValue({ email: 'valid@example.com' }),
    });
    mockGetDb.mockResolvedValue(makeMockDb({ users }) as any);

    const req = makeMockRequest({
      method: 'POST',
      body: {
        firstName: 'A',
        lastName: 'B',
        email: 'valid@example.com',
        password: 'Test1234!Secure',
        confirmPassword: 'Test1234!Secure',
      },
    });
    const res = makeMockResponse();
    await handler(req, res);
    expect(res.statusCode).toBe(409);
    expect((res.body as any).error).toMatch(/account with this email already exists/i);
  });
});
