/**
 * Persistence helpers for the site-wide cookie-consent notice.
 *
 * Storage is best-effort: when localStorage is unavailable (private mode,
 * embedded contexts) we treat consent as already given so visitors aren't
 * repeatedly prompted.
 */
const STORAGE_KEY = 'simtest.cookieConsent.v1';

export function hasCookieConsent(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) != null;
  } catch {
    return true;
  }
}

export function markCookieConsentAccepted(): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now()));
  } catch {
    /* best-effort */
  }
}
