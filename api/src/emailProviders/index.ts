import type { Db } from 'mongodb';
import type { EmailProviderConfig, EmailProviderId } from '@simtest/shared';
import { DEFAULT_EMAIL_PROVIDER_CONFIG } from '@simtest/shared';
import { getPlatformSettings } from '../platformSettings.js';
import type { EmailSender, SenderIdentity } from './types.js';
import { resendSender } from './resend.js';
import { sendgridSender } from './sendgrid.js';
import { mandrillSender } from './mandrill.js';
import { sesSender } from './ses.js';
import { smtpSender } from './smtp.js';

const SENDERS: Record<EmailProviderId, EmailSender> = {
  resend: resendSender,
  sendgrid: sendgridSender,
  mailchimp: mandrillSender,
  ses: sesSender,
  smtp: smtpSender,
};

export function getSender(provider: EmailProviderId): EmailSender {
  return SENDERS[provider] ?? resendSender;
}

export function listSenderStatus(): Array<{ id: EmailProviderId; configured: boolean }> {
  return (Object.keys(SENDERS) as EmailProviderId[]).map((id) => ({
    id,
    configured: SENDERS[id].isConfigured(),
  }));
}

/** Resolve the non-secret provider config from platform settings (with defaults). */
export async function resolveEmailConfig(db: Db): Promise<EmailProviderConfig> {
  const settings = await getPlatformSettings(db);
  return { ...DEFAULT_EMAIL_PROVIDER_CONFIG, ...(settings.email ?? {}) };
}

export function identityFrom(config: EmailProviderConfig): SenderIdentity {
  return {
    fromName: config.fromName,
    fromAddress: config.fromAddress,
    sesRegion: config.sesRegion,
  };
}

export type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';
