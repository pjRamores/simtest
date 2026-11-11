import { useAdsConfig } from '@/hooks/useAdsConfig';
import { useAuthStore } from '@/stores/authStore';
import { useConsentStore } from '@/stores/consentStore';

/**
 * Single decision point for "should we render ads right now?".
 *
 * In `testMode` we allow labelled placeholders without a publisher id so
 * preview deploys and E2E runs show reserved ad space — but consent (when
 * required) still gates every render.
 *
 * Otherwise returns false if any of these hold:
 *  - Ads config has not loaded yet
 *  - Master `enabled` flag is off
 *  - No publisher id configured
 *  - The current user is premium AND `premiumExempt` is true
 *  - `requireConsent` is true AND consent state is not "granted"
 */
export function useShouldShowAds(): boolean {
  const { config, loaded } = useAdsConfig();
  const user = useAuthStore((s) => s.user);
  const consent = useConsentStore((s) => s.record);
  const hydrated = useConsentStore((s) => s.hydrated);

  if (!loaded) return false;
  if (!config.enabled) return false;
  if (config.premiumExempt && user?.premium) return false;
  // Consent gates every ad render, including test-mode placeholders.
  if (config.requireConsent) {
    if (!hydrated) return false;
    if (consent.state !== 'granted') return false;
  }
  if (config.testMode) return true;
  if (!config.publisherId) return false;
  return true;
}
