import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'node:crypto';
import * as bcrypt from '@node-rs/bcrypt';
import { getDb } from '../../src/db.js';
import { validatePassword } from '@simtest/shared';
import { withSecurity } from '../../src/security/middleware.js';

async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const { token, newPassword, confirmNewPassword } = req.body ?? {};

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ success: false, error: 'Reset token is required.' });
  }

  if (!newPassword || !confirmNewPassword) {
    return res.status(400).json({ success: false, error: 'All fields are required.' });
  }

  const pwCheck = validatePassword(newPassword);
  if (!pwCheck.isValid) {
    return res.status(400).json({
      success: false,
      error: `Password requirements not met: ${pwCheck.errors.join(', ')}.`,
    });
  }

  if (newPassword !== confirmNewPassword) {
    return res.status(400).json({ success: false, error: 'Passwords do not match.' });
  }

  const db = await getDb();
  const users = db.collection('users');

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await users.findOne({
    resetToken: tokenHash,
    resetTokenExpiry: { $gt: new Date() },
  });

  if (!user) {
    return res.status(400).json({
      success: false,
      error: 'Invalid or expired reset token.',
    });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await users.updateOne(
    { _id: user._id },
    {
      $set: {
        passwordHash,
        'auth.passwordHash': passwordHash,
        'auth.hasPassword': true,
        // Kill every live session: a password reset must lock out attackers
        // holding a stolen JWT (per-session revoke + global checkpoint).
        tokenInvalidatedAt: new Date(),
        updatedAt: new Date(),
      },
      $unset: { resetToken: '', resetTokenExpiry: '' },
    },
  );
  await db.collection('user_sessions').updateMany(
    { userId: user._id, revoked: false },
    { $set: { revoked: true, revokedAt: new Date() } },
  );

  return res.status(200).json({
    success: true,
    data: { message: 'Password reset successfully.' },
  });
}

export default withSecurity({ endpoint: 'POST /api/auth/reset-password' })(handler);
