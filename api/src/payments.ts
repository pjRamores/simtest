import { type Db, type Document, ObjectId, type WithId } from 'mongodb';
import type { PremiumPlan, PromoCode } from '@simtest/shared';
import { getPaymentConfig, getPlanById } from './paymentConfig.js';
import { grantPremium, isPremiumActive, normalizeSubscription } from './subscription.js';

export async function nextPaymentSubmissionNumber(db: Db): Promise<string> {
    const col = db.collection('counters');
    const doc = (await col.findOneAndUpdate(
        { _id: 'payment_submission' as unknown as ObjectId },
        { $inc: { value: 1 } },
        { upsert: true, returnDocument: 'after' },
    )) as unknown as { value?: number } | null;
    const value = doc?.value ?? 1;
    return `PAY-${String(value).padStart(6, '0')}`;
}

export function cleanPromoCode(input: string): string {
    return String(input || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '');
}

export interface PromoValidationResult {
    valid: boolean;
    reason: string | null;
    promo: WithId<PromoCode & Document> | null;
}

export async function validatePromoCode(db: Db, userId: ObjectId, codeRaw: string): Promise<PromoValidationResult> {
    const code = cleanPromoCode(codeRaw);
    if (!code) return { valid: false, reason: 'Invalid code', promo: null };

    const promo = (await db.collection('promo_codes').findOne({ code })) as WithId<PromoCode & Document> | null;
    if (!promo || !promo.isActive) return { valid: false, reason: 'Invalid code', promo: null };

    const now = Date.now();
    if (promo.validFrom && new Date(promo.validFrom).getTime() > now) {
        return { valid: false, reason: 'Code is not active yet', promo: null };
    }
    if (promo.validUntil && new Date(promo.validUntil).getTime() < now) {
        return { valid: false, reason: 'Code expired', promo: null };
    }
    if (promo.maxUses !== null && promo.currentUses >= promo.maxUses) {
        return { valid: false, reason: 'Code usage limit reached', promo: null };
    }

    const userUses = (promo.usedBy ?? []).filter((u) => String(u.userId) === userId.toHexString()).length;
    if (userUses >= (promo.maxUsesPerUser ?? 1)) {
        return { valid: false, reason: 'Code already used', promo: null };
    }

    if (promo.restrictToNewUsers) {
        const user = await db.collection('users').findOne({ _id: userId });
        if (user) {
            const subscription = normalizeSubscription(user as Record<string, unknown>);
            if (subscription.premium?.history?.length) {
                return { valid: false, reason: 'Code only for new users', promo: null };
            }
        }
    }

    return { valid: true, reason: null, promo };
}

export function applyPromoDiscount(plan: PremiumPlan, promo: PromoCode | null): number {
    if (!promo || promo.type !== 'discount') return plan.price;
    let amount = plan.price;
    if (promo.grant.discountPercent) {
        amount = amount * (1 - promo.grant.discountPercent / 100);
    }
    if (promo.grant.discountAmount) {
        amount = amount - promo.grant.discountAmount;
    }
    return Math.max(0, Math.round(amount));
}

export async function recordPromoUse(db: Db, promoId: ObjectId | string, userId: ObjectId, submissionId: ObjectId | null): Promise<boolean> {
    const normalizedPromoId = typeof promoId === 'string' ? new ObjectId(promoId) : promoId;
    // Atomic claim: only increment when global and per-user limits are not yet reached.
    // Losers get modifiedCount 0 instead of over-redeeming under concurrency.
    const res = await db.collection('promo_codes').updateOne(
        {
            _id: normalizedPromoId,
            $and: [
                { $or: [{ maxUses: null }, { $expr: { $lt: ['$currentUses', '$maxUses'] } }] },
                {
                    $expr: {
                        $lt: [
                            {
                                $size: {
                                    $filter: {
                                        input: { $ifNull: ['$usedBy', []] },
                                        cond: { $eq: ['$$this.userId', userId] },
                                    },
                                },
                            },
                            { $ifNull: ['$maxUsesPerUser', 1] },
                        ],
                    },
                },
            ],
        },
        {
            $inc: { currentUses: 1 },
            $push: {
                usedBy: {
                    userId,
                    usedAt: new Date().toISOString(),
                    submissionId,
                },
            },
            $set: { updatedAt: new Date().toISOString() },
        } as never,
    );
    return (res.modifiedCount ?? 0) > 0;
}
export async function redeemPromoCode(
  db: Db,
  userId: ObjectId,
  codeRaw: string,
) : Promise<{
  redeemed: boolean;
  result: { tier: 'free' | 'premium'; endDate: string | null } | null;
  reason?: string;
}> {
  const check = await validatePromoCode(db, userId, codeRaw);
  if (!check.valid || !check.promo) {
    return { redeemed: false, result: null, reason: check.reason ?? 'Invalid code' };
  }

  const promo = check.promo;
  if (promo.type === 'discount') {
    return { redeemed: true, result: null };
  }

  const config = await getPaymentConfig(db);
  const defaultPlan = config.plans.find((p) => p.isActive) ?? config.plans[0];
  if (!defaultPlan) return { redeemed: false, result: null, reason: 'No active plans configured' };

  let plan = defaultPlan;
  if (promo.grant.planId) {
    const matched = getPlanById(config, promo.grant.planId);
    if (matched) plan = matched;
  }

  if (promo.grant.durationDays && promo.grant.durationDays > 0) {
    plan = {
      ...plan,
      duration: promo.grant.durationDays,
      isLifetime: false,
      id: `${plan.id}_promo_${promo._id.toString()}`,
    };
  }

  if (promo.code === 'LIFETIME') {
    plan = { ...plan, isLifetime: true, duration: 0, id: `${plan.id}_lifetime_${promo._id.toString()}` };
  }

  // Claim atomically before granting so concurrent redeems cannot over-use.
  const claimed = await recordPromoUse(db, promo._id, userId, null);
  if (!claimed) {
    return { redeemed: false, result: null, reason: 'Code usage limit reached' };
  }

  let updatedSub;
  try {
    updatedSub = await grantPremium(db, {
      userId,
      plan,
      source: 'promo_code',
    });
  } catch (err) {
    // Best-effort compensation: release the claim when granting fails.
    await db.collection('promo_codes').updateOne({ _id: promo._id } as never, { $inc: { currentUses: -1 } } as never).catch(() => undefined);
    throw err;
  }

  return {
    redeemed: true,
    result: {
      tier: isPremiumActive(updatedSub) ? 'premium' : 'free',
      endDate: updatedSub.premium?.endDate ?? null,
    },
  };
}

export function computePlanPriceWithPromo(plan: PremiumPlan, promo: PromoCode | null): number {
  return applyPromoDiscount(plan, promo);
}
