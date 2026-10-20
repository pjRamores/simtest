import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
 import { getPlatformSettings } from '../../../src/platformSettings.js';

/**
 * POST /api/admin/exam-catalog/publish
 *
 * Exports the admin-controlled exam catalog visibility config as a static
 * JSON snapshot for client/public/data/exam-catalog.json. The hub reads this
 * snapshot to render exam visibility without a runtime API call.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const db = await getDb();
    const settings = await getPlatformSettings(db);
    const exams = settings.exams ?? {
      disabledSlugs: [],
      disabledCategories: [],
      comingSoonSlugs: [],
    };

    const catalog = {
      disabledSlugs: [...(exams.disabledSlugs ?? [])],
      disabledCategories: [...(exams.disabledCategories ?? [])],
      comingSoonSlugs: [...(exams.comingSoonSlugs ?? [])],
      templates: {
        default: exams.templates?.default,
        byCategory: { ...(exams.templates?.byCategory ?? {}) },
        bySlug: { ...(exams.templates?.bySlug ?? {}) },
      },
    };

    const payload = {
      version: 2,
      publishedAt: new Date().toISOString(),
      publishedBy: admin.email,
      meta: {
        hiddenExams: catalog.disabledSlugs.length,
        hiddenCategories: catalog.disabledCategories.length,
        comingSoonExams: catalog.comingSoonSlugs.length,
      },
      exams: catalog,
    };

    return res.status(200).json({
      success: true,
      data: {
        exported: true,
        contentSize: JSON.stringify(payload).length,
        payload,
      },
    });
  } catch (error) {
    console.error('Exam catalog publish error:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to publish exam catalog',
    });
  }
}