import { randomUUID } from 'node:crypto';
import { apiPost } from './api';
import { closeMongo, createVerifiedReviewee, deleteTestUser, forceVerifyUser } from './db';

export interface TestUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  token: string;
}

/**
 * Creates a verified test user via the API + direct DB verify,
 * then logs in and returns the JWT token.
 * Call teardown() in afterAll to clean up.
 */
export async function createTestUser(): Promise<TestUser> {
  const suffix = randomUUID().slice(0, 8);
  const email = `pw_e2e_${suffix}@upcat-playwright.test`;
  const password = 'E2eTest1234!';
  const firstName = 'E2E';
  const lastName = `User_${suffix}`;

  const register = await apiPost('/auth/register', {
    firstName,
    lastName,
    email,
    password,
    confirmPassword: password,
  });

  // First try login directly. In many local envs email verification is disabled.
  let login = await apiPost('/auth/login', { email, password });
  let token: string = login.body?.data?.token ?? '';
  if (token) {
    return { email, password, firstName, lastName, token };
  }

  // If registration is disabled, create a verified reviewee directly in DB.
  if (register.body?.error === 'New registrations are temporarily disabled.') {
    await createVerifiedReviewee({ email, password, firstName, lastName });
    login = await apiPost('/auth/login', { email, password });
    token = login.body?.data?.token ?? '';
    if (token) {
      return { email, password, firstName, lastName, token };
    }
  }

  // If login failed due verification, fall back to DB verification helper.
  await forceVerifyUser(email);
  login = await apiPost('/auth/login', { email, password });
  token = login.body?.data?.token ?? '';
  if (!token) throw new Error(`Login failed for ${email}: ${JSON.stringify(login.body)}`);

  return { email, password, firstName, lastName, token };
}

export async function teardownTestUser(email: string) {
  await deleteTestUser(email);
  await closeMongo();
}
