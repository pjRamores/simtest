/**
 * Platform-wide settings.
 *     GET /api/admin/settings   → current settings
 *     PUT /api/admin/settings   → patch settings
 */
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireAdmin } from '../../../src/auth.js';
import { getDb } from '../../../src/db.js';
import { getPlatformSettings, savePlatformSettings } from '../../../src/platformSettings.js';
import { logActivity } from '../../../src/activityLog.js';
import type { PlatformSettings, ExamTemplateMapping, ExamScoringConfig } from '@simtest/shared';
import { SOCIAL_PROVIDERS, type SocialProvider, EXAMS, EXAM_CATEGORIES, EXAM_TEMPLATE_IDS, isValidExamTemplateId } from '@simtest/shared';
import { getAuthProviderSettings } from '../../src/oidc/settings.js';

const SCORING_MODES = new Set(['raw', 'percentage', 'scaled']);
const SCORING_NUMBER_KEYS = ['correct', 'incorrect', 'unanswered', 'passingPercentage', 'scaledMin', 'scaledMax', 'scaledPassing'] as const;

function sanitizeScoringConfig(raw: unknown): Partial<ExamScoringConfig> {
    if (!raw || typeof raw !== 'object') return {};
    const r = raw as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of SCORING_NUMBER_KEYS) {
        if (typeof r[key] === 'number' && Number.isFinite(r[key])) out[key] = r[key];
    }
    if (typeof r.mode === 'string' && SCORING_MODES.has(r.mode)) out.mode = r.mode;
    return out as Partial<ExamScoringConfig>;
}

function sanitizeScoringMap(raw: unknown, isValidKey: (key: string) => boolean): Record<string, Partial<ExamScoringConfig>> {
    if (!raw || typeof raw !== 'object') return {};
    const out: Record<string, Partial<ExamScoringConfig>> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        if (!isValidKey(key)) continue;
        const cfg = sanitizeScoringConfig(value);
        if (Object.keys(cfg).length > 0) out[key] = cfg;
    }
    return out;
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const db = await getDb();

  if (req.method === 'GET') {
    const current = await getPlatformSettings(db);
    return res.status(200).json({ success: true, data: current });
  }

  if (req.method === 'PUT') {
    const patch = (req.body ?? {}) as Partial<PlatformSettings>;

    // Sanitize scoring overrides (drop unknown fields / invalid keys).
    if (patch.scoring) {
      patch.scoring = sanitizeScoringConfig(patch.scoring) as PlatformSettings['scoring'];
    }
    if (patch.scoringByCategory) {
      const validCats = new Set<string>(EXAM_CATEGORIES);
      patch.scoringByCategory = sanitizeScoringMap(patch.scoringByCategory, (c) => validCats.has(c));
    }
    if (patch.scoringByExam) {
      patch.scoringByExam = sanitizeScoringMap(patch.scoringByExam, (slug) => slug in EXAMS);
    }

    // Sanitize exam visibility toggles: only keep known slugs / categories.
    if (patch.exams) {
      const validCategories = new Set<string>(EXAM_CATEGORIES);

      // Sanitize the template mapping: drop unknown ids / slugs / categories.
      let templates: ExamTemplateMapping | undefined = undefined;
      const rawTemplates = patch.exams.templates;
      if (rawTemplates) {
        const filterMap = (map: Record<string, string> | undefined, isValidKey: (key: string) => boolean): Record<string, string> => {
          const out: Record<string, string> = {};
          for (const [key, id] of Object.entries(map ?? {})) {
            if (isValidKey(key) && isValidExamTemplateId(id)) out[key] = id;
          }
          return out;
        };
        templates = {
          default: isValidExamTemplateId(rawTemplates.default) ? rawTemplates.default : EXAM_TEMPLATE_IDS[0],
          byCategory: filterMap(rawTemplates.byCategory, (cat) => validCategories.has(cat)),
          bySlug: filterMap(rawTemplates.bySlug, (slug) => slug in EXAMS),
        };
      }

      patch.exams = {
        disabledSlugs: Array.from(new Set((patch.exams.disabledSlugs ?? [])).filter((slug) => slug in EXAMS)),
        disabledCategories: Array.from(new Set((patch.exams.disabledCategories ?? [])).filter((cat) => validCategories.has(cat))),
        comingSoonSlugs: Array.from(new Set((patch.exams.comingSoonSlugs ?? [])).filter((slug) => slug in EXAMS))),
        ...(templates ? { templates } : { }),
      };
    }

    const current = await getPlatformSettings(db);
    const nextRegistration = {
      ...current.registration,
      ...(patch.registration ?? {}),
    };
    // Only guard on an actual transition to "email sign-up off" so unrelated
    // settings saves aren't blocked when it is already disabled or was never
    // explicitly enabled (legacy docs where the field is absent).
    const turningOffEmailSignup = nextRegistration.allowEmailSignup === false && current.registration.allowEmailSignup === true;

    if (turningOffEmailSignup) {
      const authSettings = await getAuthProviderSettings(db);
      const hasEnabledSocialProvider = (SOCIAL_PROVIDERS as readonly SocialProvider[]).some((provider) => {
        const cfg = authSettings.providers[provider];
        return Boolean(cfg?.enabled && cfg.clientId);
      });
      if (!hasEnabledSocialProvider) {
        return res.status(400).json({
          success: false,
          error: 'At least one social login provider must be enabled and configured (client ID) before disabling email sign-up.',
        });
      }
    }

    const merged = await savePlatformSettings(db, patch);
    await logActivity(db, {
      actorId: admin._id,
      actorRole: 'admin',
      action: 'admin.settings_updated',
      targetType: 'settings',
      targetId: null,
    });
    return res.status(200).json({ success: true, data: merged });
  }

  res.setHeader('Allow', 'GET,PUT');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
