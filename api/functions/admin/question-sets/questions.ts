/**
 * POST /api/admin/question-sets/:id/questions
 *
 * Manually assign or remove questions for a set.
 *   body: { add?: string[], remove?: string[] }
 *
 * Only published + unassigned questions can be added; removing a question
 * returns it to the shared pool.
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getExamDbForRequest } from '../../../src/examRequest.js';
import { logActivity } from '../../../src/activityLog.js';
import { assignQuestionsToSet, removeQuestionsFromSet } from '../../../src/questionSetAssignment.js';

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

  const body = (req.body ?? {}) as { add?: unknown; remove?: unknown };
  const add = Array.isArray(body.add) ? body.add.map((v) => String(v)) : [];
  const remove = Array.isArray(body.remove) ? body.remove.map((v) => String(v)) : [];

  if (add.length === 0 && remove.length === 0) {
    return res.status(400).json({ success: false, error: "Provide 'add' and/or 'remove' arrays" });
  }

  try {
    const db = await getExamDbForRequest(req);
    const assignResult = add.length > 0 ? await assignQuestionsToSet(db, id, add) : { added: 0, skipped: [] };
    const removeResult = remove.length > 0 ? await removeQuestionsFromSet(db, id, remove) : { removed: 0 };

    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'question_set.questions_updated',
      targetType: 'question_set',
      targetId: id,
      metadata: { added: assignResult.added, removed: removeResult.removed },
    });

    return res.status(200).json({
      success: true,
      data: {
        added: assignResult.added,
        skipped: assignResult.skipped,
        removed: removeResult.removed,
      },
    });
  } catch (err) {
    console.error('[question-sets] assign error:', err);
    return res.status(500).json({ success: false, error: 'Failed to update set questions' });
  }
}
