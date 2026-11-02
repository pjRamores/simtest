import { describe, expect, it } from 'vitest';
import { AD_SLOT_IDS, CONSENT_STORAGE_KEY, CONSENT_VERSION, DEFAULT_ADS_SETTINGS, DEFAULT_CONSENT, isValidPublisherId } from '@simtest/shared';

describe('shared/ads', () => {
  it('ships disabled by default', () => {
    expect(DEFAULT_ADS_SETTINGS.enabled).toBe(false);
    expect(DEFAULT_ADS_SETTINGS.publisherId).toBe('');
    expect(DEFAULT_ADS_SETTINGS.requireConsent).toBe(true);
    expect(DEFAULT_ADS_SETTINGS.premiumExempt).toBe(true);
    expect(DEFAULT_ADS_SETTINGS.slots).toEqual({});
  });

  it('default consent is unset and pinned to current version', () => {
    expect(DEFAULT_CONSENT.state).toBe('unset');
    expect(DEFAULT_CONSENT.version).toBe(CONSENT_VERSION);
    expect(DEFAULT_CONSENT.decidedAt).toBeNull();
  });

  it('exposes a stable storage key namespace', () => {
    expect(CONSENT_STORAGE_KEY).toMatch(/^upcat\.consent\./);
  });

  it('isValidPublisherId accepts well-formed ids and rejects bad ones', () => {
    expect(isValidPublisherId('ca-pub-1234567890123456')).toBe(true);
    expect(isValidPublisherId('  ca-pub-1234567890  ')).toBe(true);
    expect(isValidPublisherId('ca-pub-')).toBe(false);
    expect(isValidPublisherId('pub-1234567890123456')).toBe(false);
    expect(isValidPublisherId('ca-pub-abc')).toBe(false);
    expect(isValidPublisherId('')).toBe(false);
  });

  it('ships at least the landing in-content slot id', () => {
    expect(AD_SLOT_IDS).toContain('landing_in_content');
  });
});
