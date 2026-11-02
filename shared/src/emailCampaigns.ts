/**
 * Email campaign feature - shared types and provider metadata.
 *
 * Used by the admin API (campaign CRUD + dispatch) and the admin UI. Secret
 * provider credentials live in environment variables (see `envVars`); only the
 * active-provider selection and non-seCRET config are persisted in
 * `PlatformSettings.email`.
 */

export type EmailProviderId = 'resend' | 'sendgrid' | 'ses' | 'mailchimp' | 'smtp';

export interface EmailProviderMeta {
  id: EmailProviderId;
  label: string;
  /** Environment variables the operator must configure for this provider. */
  envVars: string[];
  docsUrl: string;
}

export const EMAIL_PROVIDERS: readonly EmailProviderMeta[] = [
  {
    id: 'resend',
    label: 'Resend',
    envVars: ['RESEND_API_KEY'],
    docsUrl: 'https://resend.com/docs',
  },
  {
    id: 'sendgrid',
    label: 'SendGrid',
    envVars: ['SENDGRID_API_KEY'],
    docsUrl: 'https://docs.sendgrid.com',
  },
  {
    id: 'ses',
    label: 'Amazon SES',
    envVars: ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'SES_REGION'],
    docsUrl: 'https://docs.aws.amazon.com/ses/',
  },
  {
    id: 'mailchimp',
    label: 'Mailchimp (Mandrill)',
    envVars: ['MANDRILL_API_KEY'],
    docsUrl: 'https://mailchimp.com/developer/transactional/',
  },
  {
    id: 'smtp',
    label: 'SMTP (generic)',
    envVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD'],
    docsUrl: 'https://nodemailer.com/smtp/',
  },
]

export const EMAIL_PROVIDER_IDS: readonly EmailProviderId[] = EMAIL_PROVIDERS.map((p) => p.id);

export type CampaignStatus = 'draft' | 'scheduled' | 'queued' | 'sending' | 'sent' | 'failed' | 'cancelled';

export type CampaignContentFormat = 'markdown' | 'html';

/**
 * Audience-selection filters. Marketing consent is always enforced on the
 * server for `to` recipients regardless of what the UI sends.
 */

export interface RecipientFilter {
  /** Restrict to accounts with a verified email. */
  onlyVerified?: boolean;
  /** Restrict to active (non-disabled) accounts. */
  onlyActive?: boolean;
  /** "all" (default), "reviewee", or "admin". */
  role?: 'all' | 'reviewee' | 'admin';
  /** "all" (default), "free", or "premium". */
  subscriptionTier?: 'all' | 'free' | 'premium';
  /** Exam slug scope for activity-based filters (e.g. submitted a mock exam). */
  examSlug?: string | null;
  /** Only users who have completed (submitted) at least one mock exam. */
  submittedMockExam?: boolean;
  /** ISO date bounds on account creation. */
  signedUpAfter?: string | null;
  signedUpBefore?: string | null;
  /** ISO date bounds on last login. */
  lastActiveAfter?: string | null;
  lastActiveBefore?: string | null;
}

export interface EmailCampaign {
  _id: string;
  name: string;
  subject: string;
  preheader: string | null;
  fromName: string;
  replyTo: string | null;
  provider: EmailProviderId;
  content: { format: CampaignContentFormat; body: string };
  cc: string[];
  bcc: string[];
  filters: RecipientFilter;
  status: CampaignStatus;
  scheduledAt: string | null;
  stats: { total: number; sent: number; failed: number; skipped: number };
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export type CampaignRecipientKind = 'to' | 'cc' | 'bcc';
export type CampaignRecipientStatus = 'pending' | 'sent' | 'failed' | 'skipped';
export interface EmailCampaignRecipient {
  _id: string;
  campaignId: string;
  userId: string | null;
  email: string;
  firstName: string | null;
  kind: CampaignRecipientKind;
  status: CampaignRecipientStatus;
  unsubToken: string;
  attempts: number;
  error: string | null;
  providerMessageId: string | null;
  updatedAt: string;
}

export interface EmailSuppression {
  _id: string;
  email: string;
  reason: 'unsubscribe' | 'bounce' | 'complaint' | 'manual';
  createdAt: string;
}

export interface RecipientPreview {
  total: number;
  sample: Array<{ email: string; firstName: string | null }>;
}

/** Non-secret provider configuration persisted in platform settings. */
export interface EmailProviderConfig {
  provider: EmailProviderId;
  fromName: string;
  fromAddress: string;
  /** Region for Amazon SES (ignored by other providers). */
  sesRegion?: string;
}

export const DEFAULT_EMAIL_PROVIDER_CONFIG: EmailProviderConfig = {
  provider: 'resend',
  fromName: 'SimTest',
  fromAddress: 'noreply@simtest.uk',
  sesRegion: 'us-east-1',
};

/** How many pending recipients a single dispatch cron run processes. */
export const CAMPAIGN_DISPATCH_BATCH = 100;
