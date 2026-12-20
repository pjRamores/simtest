import type { VercelRequest, VercelResponse } from '@vercel/node';
import { CONTACT_LIMITS, CONTACT_SUBJECTS, validateEmail } from '@simtest/shared';
import { getDb } from '../src/db.js';
import { withSecurity } from '../src/security/middleware.js';

/**
 * POST /api/contact - public contact form.
 * Body: { name, email, subject, message }.
 *
 * Validates against the shared CONTACT_LIMITS/CONTACT_SUBJECTS, applies a
 * per-email rate limit (CONTACT_LIMITS.maxPerHour), and stores the message
 * in `contact_messages` for the admin support dashboard.
 */
async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const body = (req.body ?? {}) as { name?: unknown; email?: unknown; subject?: unknown; message?: unknown };
  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const subject = String(body.subject ?? '').trim();
  const message = String(body.message ?? '').trim();

  if (!name || name.length > CONTACT_LIMITS.nameMax) {
    return res.status(400).json({ success: false, error: `Name must be 1-${CONTACT_LIMITS.nameMax} characters.` });
  }
  if (!validateEmail(email) || email.length > CONTACT_LIMITS.emailMax) {
    return res.status(400).json({ success: false, error: 'A valid email address is required.' });
  }
  if (!(CONTACT_SUBJECTS as readonly string[]).includes(subject)) {
    return res.status(400).json({ success: false, error: 'Invalid subject.' });
  }
  if (message.length < CONTACT_LIMITS.messageMin || message.length > CONTACT_LIMITS.messageMax) {
    return res
      .status(400)
      .json({ success: false, error: `Message must be ${CONTACT_LIMITS.messageMin}-${CONTACT_LIMITS.messageMax} characters.` });
  }

  const db = await getDb();
  const hourAgo = new Date(Date.now() - 3_600_000);
  const recent = await db.collection('contact_messages').countDocuments({ email, createdAt: { $gte: hourAgo } });
  if (recent >= CONTACT_LIMITS.maxPerHour) {
    return res.status(429).json({ success: false, error: 'Too many messages. Please try again later.' });
  }

  await db.collection('contact_messages').insertOne({
    name,
    email,
    subject,
    message,
    status: 'new',
    createdAt: new Date(),
  });
  return res.status(201).json({ success: true, data: { sent: true } });
}

export default withSecurity({ endpoint: 'POST /api/contact' })(handler);
