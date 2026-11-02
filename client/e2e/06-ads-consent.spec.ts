/**
 * Consent banner + AdSense gating e2e.
 *
 * Verifies that, in the default disabled-ads configuration, no consent
 * banner is shown and no AdSense script is injected. Then mocks
 * `/api/ads/config` with an enabled payload and verifies the banner
 * appears, persists the user's choice, and unblocks the script load
 * on accept.
 */
import { expect, test } from '@playwright/test';
import { isApiAvailable } from './helpers/api';

const ENABLED_CONFIG = {
  enabled: true,
  publisherId: 'ca-pub-1234567890123456',
  requireConsent: true,
  premiumExempt: true,
  testMode: true,
  lazyLoad: true,
  slots: {
    landing_in_content: { slot: '111111111', format: 'auto', responsive: true },
  },
};

const DISABLED_CONFIG = {
  enabled: false,
  publisherId: '',
  requireConsent: true,
  premiumExempt: true,
  testMode: false,
  lazyLoad: true,
  slots: {},
};

function staticAdsSnapshot(config: typeof ENABLED_CONFIG | typeof DISABLED_CONFIG) {
  return {
    version: 1,
    publishedAt: '2026-01-01T00:00:00.000Z',
    publishedBy: 'playwright',
    meta: {
      adsEnabled: config.enabled,
      configuredSlots: Object.keys(config.slots ?? {}).length,
    },
    config,
  };
}
test.describe('consent + ads gating', () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
    // Clear stored consent only on the FIRST navigation within each test.
    // sessionStorage survives page.reload() but is reset between tests,
    // so the reload assertion can verify that accepted consent persists.
    await context.addInitScript(() => {
      if (!window.sessionStorage.getItem('__test_consent_cleared__')) {
        window.sessionStorage.setItem('__test_consent_cleared__', '1');
        try {
          window.localStorage.removeItem('upcat.consent.v1');
        } catch {
          // ignore
        }
      }
    });
  });

  test('no banner and no AdSense script when ads disabled', async ({ page }) => {
    await page.route('**/data/ads-config.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(staticAdsSnapshot(DISABLED_CONFIG)),
      });
    });
    await page.goto('/');
    // Banner should never appear.
    await expect(page.getByTestId('consent-banner')).toHaveCount(0);
    // No AdSense script injection.
    await expect(page.locator('script[src*="pagead2.googlesyndication.com"]')).toHaveCount(0);
  });

  test('banner appears, accept hides it and unlocks ad placeholder', async ({ page }) => {
    await page.route('**/data/ads-config.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(staticAdsSnapshot(ENABLED_CONFIG)),
      });
    });
    await page.goto('/');

    const banner = page.getByTestId('consent-banner');
    await expect(banner).toBeVisible();
    // Ad slot should not render until consent.
    await expect(page.locator('[data-ad-slot-id="landing_in_content"]')).toHaveCount(0);

    await page.getByTestId('consent-accept').click();
    await expect(banner).toHaveCount(0);

    // testMode = true -> placeholder div renders.
    const placeholder = page.locator('[data-ad-slot-id="landing_in_content"][data-ad-test="true"]');
    await expect(placeholder).toBeVisible();

    // Reload — consent is persisted, banner stays hidden, placeholder still shows.
    await page.reload();
    await expect(page.getByTestId('consent-banner')).toHaveCount(0);
    await expect(page.locator('[data-ad-slot-id="landing_in_content"][data-ad-test="true"]')).toBeVisible();
  });

  test('decline hides banner and keeps ads suppressed', async ({ page }) => {
    await page.route('**/data/ads-config.json', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(staticAdsSnapshot(ENABLED_CONFIG)),
      });
    });
    await page.goto('/');

    await expect(page.getByTestId('consent-banner')).toBeVisible();
    await page.getByTestId('consent-decline').click();
    await expect(page.getByTestId('consent-banner')).toHaveCount(0);
    await expect(page.locator('[data-ad-slot-id="landing_in_content"]')).toHaveCount(0);

    // No AdSense script after decline.
    await expect(page.locator('script[src*="pagead2.googlesyndication.com"]')).toHaveCount(0);
  });
});

test.describe('/api/ads/config', () => {
  test('returns a well-formed JSON config', async ({ request }) => {
    const apiUp = await isApiAvailable();
    test.skip(!apiUp, 'API server not available');
    const res = await request.get('/api/ads/config');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body).toHaveProperty('enabled');
    expect(body).toHaveProperty('publisherId');
    expect(body).toHaveProperty('requireConsent');
    expect(body).toHaveProperty('premiumExempt');
    expect(body).toHaveProperty('slots');
  });
});
