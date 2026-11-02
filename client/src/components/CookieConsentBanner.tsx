/**
 * Cookie consent banner.
 *
 * A lightweight, site-wide notice shown once until the visitor accepts. Unlike
 * {@link ConsentBanner} (which gates ad personalization and only appears when
 * ads require consent), this banner always informs visitors about cookie use
 * and records their acknowledgement.
 *
 * To avoid two stacked bottom bars, it suppresses itself while the ads
 * ConsentBanner is the one handling the prompt (ads enabled + require consent
 * + not yet decided). In that case the ads banner also marks this notice as
 * satisfied, so the generic bar never reappears.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAdsConfig } from '@/hooks/useAdsConfig';
import { useConsentStore } from '@/stores/consentStore';
import { useUiChromeStore } from '@/stores/uiChromeStore';
import { getActiveExamSlug, useOptionalExam } from '@/contexts/ExamContext';
import { hasCookieConsent, markCookieConsentAccepted } from '@/lib/cookieConsent';

export default function CookieConsentBanner() {
  const [accepted, setAccepted] = useState(true);
  const { config, loaded } = useAdsConfig();
  const consentState = useConsentStore((s) => s.record.state);
  const setCookieBannerOpen = useUiChromeStore((s) => s.setCookieBannerOpen);
  const exam = useOptionalExam();
  // Link to the active exam's privacy policy (falls back to the last-active
  // exam slug when rendered outside an ExamProvider, e.g. auth pages).
  const privacyPath = `/${exam?.slug ?? getActiveExamSlug()}/privacy`;

  // Read persisted state after mount to avoid a hydration flicker.
  useEffect(() => {
    setAccepted(hasCookieConsent());
  }, []);

  // Defer to the ads ConsentBanner when it is the one handling the prompt.
  const adsConsentActive = loaded && config.enabled && !!config.publisherId && config.requireConsent && consentState === 'unset';

  const visible = !accepted && !adsConsentActive;

  // Publish visibility so in-router chrome (Help FAB) can avoid overlap.
  useEffect(() => {
    setCookieBannerOpen(visible);
    return () => setCookieBannerOpen(false);
  }, [visible, setCookieBannerOpen]);

  if (!visible) return null;

  const accept = () => {
    markCookieConsentAccepted();
    setAccepted(true);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie notice"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white shadow-lg"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-700">
          We use cookies to keep you signed in, remember your preferences, and improve the SimTest experience. See our{' '}
          <Link to={privacyPath} className="underline hover:text-primary-700">
            privacy policy
          </Link>{' '}
          to learn more.
        </p>
        <div className="flex flex-shrink-0 gap-2">
          <button
            type="button"
            data-testid="cookie-consent-accept"
            onClick={accept}
            className="rounded bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}
