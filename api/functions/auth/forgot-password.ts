import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import { getDb } from '../../src/db';
import { sendPasswordResetEmail } from '../../src/email.js';
import { checkAndIncrement } from '../../src/security/rateLimit.js';
import { extractClientIp } from '../../src/security/requestContext.js';
import { RATE_WINDOWS, RESET_TOKEN_EXPIRY_HOURS } from '@simtest/shared';
import { withSecurity } from '../../src/security/middleware.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { email } = req.body ?? {};

  // Always return 200 to prevent email enumeration
  const successResponse = {
    success: true,
    data: { message: 'If that email exists, a reset link has been sent.' },
  };

  if (!email || typeof email !== 'string') {
    return res.status(200).json(successResponse);
  }
  const normalizedEmail = email.toLowerCase().trim();

  const db = await getDb();
  // Silent rate limits (always 200 to avoid user enumeration): 3/hour per
  // email, 20/hour per IP. Limited callers get the success response but no email.
  const emailLimit = await checkAndIncrement({
    scope: 'user',
    identifier: `forgot:${normalizedEmail}`,
    endpoint: 'POST /api/auth/forgot-password#perHour',
    limit: 3,
    windowMs: RATE_WINDOWS.perHour,
  });
  const ipLimit = await checkAndIncrement({
    scope: 'ip',
    identifier: extractClientIp(req),
    endpoint: 'POST /api/auth/forgot-password#perHour',
    limit: 20,
    windowMs: RATE_WINDOWS.perHour,
  });
  if (emailLimit.limited || ipLimit.limited) {
    return res.status(200).json(successResponse);
  }

  const users = db.collection('users');
  const user = await users.findOne({ email: normalizedEmail });

  if (!user) {
    return res.status(200).json(successResponse);
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  // Store only the hash: a DB read must never yield a usable reset token.
  const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
  const resetTokenExpiry = new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  await users.updateOne(
    { _id: user._id },
    {
      $set: { resetToken: resetTokenHash, resetTokenExpiry, updatedAt: new Date() },
    },
  );

  await sendPasswordResetEmail(user.email, resetToken);

  return res.status(200).json(successResponse);
}

export default withSecurity({ endpoint: 'POST /api/auth/forgot-password' })(handler);
