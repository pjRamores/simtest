/**
 * POST /api/admin/question-sets/:id/auto-fill
 *
 * Assigns published+unassigned questions to the set to meet its per-subject,
 * per-difficulty targets (oldest questions first, capped by availability).
 */

import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getExamDbForRequest, getExamSlug } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';
import { getExamSubjectKeys } from '@simtest/shared';
import { autoFillSet } from '../../../src/questionSetAssignment.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  const id = String(req.query.id ?? '').trim();
  if (!id) {
    return res.status(400).json({ success: false, error: 'Set id is required' });
  }

  try {
    const db = await getExamDbForRequest(req);
    const subjects = getExamSubjectKeys(getExamSlug(req));
    const result = await autoFillSet(db, id, subjects);

    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'question_set.auto_filled',
      targetType: 'question_set',
      targetId: id,
      metadata: { assigned: result.assigned },
    });

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    console.error('[question-sets] auto-fill error:', err);
    const message = err instanceof Error ? err.message : 'Failed to auto-fill set';
    const status = message === 'Question set not found' ? 404 : 500;
    return res.status(status).json({ success: false, error: message });
  }
}
