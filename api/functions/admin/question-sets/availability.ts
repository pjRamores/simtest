/**
 * GET /api/admin/question-sets/availability[?setId=<id>]
 *
 * Returns, per subject, the published+unassigned pool counts and the counts
 * already assigned to `setId` (when editing), so the set modal can validate
 * per-difficulty targets against real availability.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getExamDbForRequest, getExamSlug } from '../../../src/examRequest.js';
import { getExamSubjectKeys } from '@simtest/shared';
import { getSetAvailability } from '../../../src/questionSetAssignment.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const db = await getExamDbForRequest(req);
    const subjects = getExamSubjectKeys(getExamSlug(req));
    const setId = (req.query.setId as string | undefined)?.trim() || null;
    const availability = await getSetAvailability(db, subjects, setId);
    return res.status(200).json({ success: true, data: { subjects, availability } });
  } catch (err) {
    console.error('[question-sets] availability error:', err);
    return res.status(500).json({ success: false, error: 'Failed to load availability' });
  }
}
