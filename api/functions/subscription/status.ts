import type { VercelRequest, VercelResponse } from '@vercel/node';
import { requireUser } from '../../src/auth.js';
import { getDb } from '../../src/db.js';
import { getActivePlans, getPaymentConfig } from '../../src/paymentConfig.js';
import {
  currentSubscriptionSummary,
  downgradeUser,
  ensureSubscriptionCurrent,
  isPremiumActive,
} from '../../src/subscription.js';

/**
 * GET /api/subscription/status - the caller's current subscription state.
 * POST /api/subscription/status?action=cancel - cancel at period end.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await requireUser(req, res);
  if (!user) return;
  const db = await getDb();

  if (req.method === 'GET') {
    const [config, sub] = await Promise.all([getPaymentConfig(db), ensureSubscriptionCurrent(db, user._id)]);
    const summary = currentSubscriptionSummary(sub, config.plans);
    const isPremium = isPremiumActive(sub);
    const daysRemaining = summary.daysRemaining;
    return res.status(200).json({
      success: true,
      data: {
        tier: summary.tier,
        isPremium,
        isLifetime: summary.isLifetime,
        startDate: sub.premium?.startDate ?? null,
        endDate: summary.endDate,
        daysRemaining,
        planName: summary.planName,
        source: summary.source,
        isExpiringSoon: isPremium && daysRemaining !== null && daysRemaining <= 7,
        renewalOptions: getActivePlans(config),
        history: sub.premium?.history ?? [],
      },
    });
  }

  if (req.method === 'POST' && req.query.action === 'cancel') {
    const sub = await downgradeUser(db, user._id, 'user_request', false);
    return res.status(200).json({
      success: true,
      data: { cancelled: true, premiumEndsAt: sub.premium?.endDate ?? null },
    });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
