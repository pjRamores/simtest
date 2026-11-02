import { describe, expect, it } from 'vitest';
import type { PremiumPlan, PromoCode } from '@simtest/shared';
import { applyPromoDiscount, cleanPromoCode, computePlanPriceWithPromo } from '../src/payments.js';
import { isPremiumActive, normalizeSubscription } from '../src/subscription.js';

const basePlan: PremiumPlan = {
  id: '30_days',
  name: '30 Days',
  duration: 30,
  isLifetime: false,
  price: 99,
  currency: 'PHP',
  originalPrice: null,
  description: '',
  isPopular: false,
  isActive: true,
  usedBy: [],
  createdAt: new Date().toISOString(),
  createdBy: 'test',
  ...overrides,
};

function promo(overrides: Partial<PromoCode>): PromoCode {
  return {
    _id: '507f1f77bcf86cd799439011',
    code: 'TEST',
    type: 'discount',
    grant: {
      planId: null,
      durationDays: null,
      discountPercent: null,
      discountAmount: null,
    },
    maxUses: null,
    currentUses: 0,
    maxUsesPerUser: 1,
    isActive: true,
    validFrom: new Date().toISOString(),
    validUntil: null,
    restrictToNewUsers: false,
    usedBy: [],
    createdAt: new Date().toISOString(),
    createdBy: 'test',
    ...overrides,
  };
}

describe('payments helpers', () => {
  it('normalizes promo code input', () => {
    expect(cleanPromoCode(' welcome-100 !! ')).toBe('WELCOME-100');
  });

  it('applies percent and amount discounts without going negative', () => {
    const percentOnly = promo({
      grant: {
        planId: null,
        durationDays: null,
        discountPercent: 50,
        discountAmount: null,
      },
    });
    const amountOnly = promo({
      grant: {
        planId: null,
        durationDays: null,
        discountPercent: null,
        discountAmount: 200,
      },
    });

    expect(applyPromoDiscount(basePlan, percentOnly)).toBe(50);
    expect(applyPromoDiscount(basePlan, amountOnly)).toBe(0);
  });

  it('computePlanPriceWithPromo delegates to discount calculation', () => {
    const p = promo({ grant: { planId: null, durationDays: null, discountPercent: 25, discountAmount: null } });
    expect(computePlanPriceWithPromo(basePlan, p)).toBe(74);
  });
});

describe('subscription helpers', () => {
  it('normalizes missing subscription as free tier', () => {
    const normalized = normalizeSubscription({});
    expect(normalized.tier).toBe('free');
    expect(normalized.premium).toBeNull();
    expect(normalized.usage).toEqual({});
  });

  it('recognizes active and expired premium subscriptions', () => {
    const active = normalizeSubscription({
      subscription: {
        tier: 'premium',
        premium: {
          startDate: '2025-01-01T00:00:00.000Z',
          endDate: '2099-01-01T00:00:00.000Z',
          isLifetime: false,
          planId: '30_days',
          source: 'manual_payment',
          grantedBy: null,
          autoRenew: false,
          history: [],
        },
        usage: {},
      },
    });

    const expired = normalizeSubscription({
      subscription: {
        tier: 'premium',
        premium: {
          startDate: '2020-01-01T00:00:00.000Z',
          endDate: '2020-02-01T00:00:00.000Z',
          isLifetime: false,
          planId: '30_days',
          source: 'manual_payment',
          grantedBy: null,
          autoRenew: false,
          history: [],
        },
        usage: {},
      },
    });

    expect(isPremiumActive(active, new Date('2026-01-01T00:00:00.000Z'))).toBe(true);
    expect(isPremiumActive(expired, new Date('2026-01-01T00:00:00.000Z'))).toBe(false);
  });
});
