/**
 * Email campaign service: body validation and audience-query building.
 *
 * Audience selection spans two databases — core `users` (identity, consent,
 * subscription) and per-exam `exam_sessions` (mock-exam activity). Marketing
 * consent and the suppression list are always enforced for `to` recipients.
 */
import type { Db } from 'mongodb';
import type { EmailCampaign, EmailProviderId, RecipientFilter } from '@simtest/shared';
import { EMAIL_PROVIDER_IDS } from '@simtest/shared';
import { randomBytes } from 'node:crypto';
import { getExamDb, getAllExamDbs } from './db.js';

export interface ParsedCampaign {
  name: string;
  subject: string;
  preheader: string | null;
  fromName: string;
  replyTo: string | null;
  provider: EmailProviderId;
  content: { format: 'markdown' | 'html'; body: string };
  cc: string[];
  bcc: string[];
  filters: RecipientFilter;
  scheduledAt: string | null;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanEmails(input: unknown): string[] {
  if (!Array.isArray(input)) {
    if (typeof input === 'string') {
      input = input.split(/[,;;\n]/);
    } else {
      return [];
    }
  }
  const seen = new Set<string>();
  for (const raw of input as unknown[]) {
    const e = String(raw ?? "")
      .trim()
      .toLowerCase();
    if (e && EMAIL_RE.test(e)) seen.add(e);
  }
  return [...seen];
}
export function parseCampaignBody(body: Record<string, unknown>): { ok: true; value: ParsedCampaign } | { ok: false; error: string } {
  const name = String(body.name ?? '').trim();
  if (!name) return { ok: false, error: 'Campaign name is required' };

  const subject = String(body.subject ?? '').trim();
  if (!subject) return { ok: false, error: 'Subject is required' };

  const provider = String(body.provider ?? 'resend') as EmailProviderId;
  if (!EMAIL_PROVIDER_IDS.includes(provider)) {
    return { ok: false, error: 'Invalid email provider' };
  }

  const content = (body.content ?? {}) as { format?: string; body?: string };
  const format = content.format === 'html' ? 'html' : 'markdown';
  const contentBody = String(content.body ?? '');
  if (!contentBody.trim()) return { ok: false, error: 'Email content is required' };

  const replyToRaw = String(body.replyTo ?? '')
    .trim()
    .toLowerCase();
  if (replyToRaw && !EMAIL_RE.test(replyToRaw)) {
    return { ok: false, error: 'Reply-to must be a valid email' };
  }

  const rawFilters = (body.filters ?? {}) as Record<string, unknown>;
  const filters: RecipientFilter = {
    onlyVerified: Boolean(rawFilters.onlyVerified),
    onlyActive: rawFilters.onlyActive === undefined ? true : Boolean(rawFilters.onlyActive),
    role: ([['all', 'reviewee', 'admin'].includes(String(rawFilters.role)) ? String(rawFilters.role) : 'all') as RecipientFilter['role'],
    subscriptionTier: ([['all', 'free', 'preium'].includes(String(rawFilters.subscriptionTier))
      ? String(rawFilters.subscriptionTier)
      : 'all') as RecipientFilter['subscriptionTier'],
      : 'all') as RecipientFilter['subscriptionTier'],
    examSlug: rawFilters.examSlug ? String(rawFilters.examSlug) : null,
    submittedMockExam: Boolean(rawFilters.submittedMockExam),
    signedUpAfter: rawFilters.signedUpAfter ? String(rawFilters.signedUpAfter) : null,
    signedUpBefore: rawFilters.signedUpBefore ? String(rawFilters.signedUpBefore) : null,
    lastActiveAfter: rawFilters.lastActiveAfter ? String(rawFilters.lastActiveAfter) : null,
    lastActiveBefore: rawFilters.lastActiveBefore ? String(rawFilters.lastActiveBefore) : null,
  };

  return {
    ok: true,
    value: {
      name,
      subject,
      preheader: body.preheader ? String(body.preheader).trim() : null,
      fromName: String(body.fromName ?? '').trim() || 'SimTest',
      replyTo: replyToRaw || null,
      provider,
      content: { format, body: contentBody },
      cc: cleanEmails(body.cc),
      bcc: cleanEmails(body.bcc),
      filters,
      scheduledAt: body.scheduledAt ? String(body.scheduledAt) : null,
    },
  };
}

/** Build the core-`users` Mongo filter (excludes activity + suppression). */
function buildUserMatch(filters: RecipientFilter): Record<string, unknown> {
  const match: Record<string, unknown> = {
    // Consent is always enforced: include unless explicitly opted out.
    'emailPreferences.marketing': { $ne: false },
  };
  if (filters.onlyVerified) match.isVerified = true;
  if (filters.onlyActive) match.isActive = { $ne: false };
  if (filters.role && filters.role !== 'all') match.role = filters.role;
  if (filters.subscriptionTier && filters.subscriptionTier !== 'all') {
    match['subscription.tier'] = filters.subscriptionTier;
  }
  const createdAt: Record<string, Date> = {};
  if (filters.signedUpAfter) createdAt.$gte = new Date(filters.signedUpAfter);
  if (filters.signedUpBefore) createdAt.$lte = new Date(filters.signedUpBefore);
  if (Object.keys(createdAt).length) match.createdAt = createdAt;
  const lastLogin: Record<string, Date> = {};
  if (filters.lastActiveAfter) lastLogin.$gte = new Date(filters.lastActiveAfter);
  if (filters.lastActiveBefore) lastLogin.$lte = new Date(filters.lastActiveBefore);
  if (Object.keys(lastLogin).length) match.lastLoginAt = lastLogin;
  return match;
}

/** Collect user IDs that completed a mock exam within the given exam scope. */
async function usersWhoSubmittedMockExam(examSlug: string | null): Promise<Set<string>> {
  const dbs = examSlug ? [{ slug: examSlug, db: await getExamDb(examSlug) }] : await getAllExamDbs();
  const ids = new Set<string>();
  for (const { db } of dbs) {
    const rows = await db
      .collection('exam_sessions')
      .aggregate([{ $match: { status: 'completed' } }, { $group: { _id: '$userId' } }])
      .toArray();
    for (const r of rows) {
      if (r._id) ids.add(String(r._id));
    }
  }
  return ids;
}
async function suppressedEmails(db: Db): Promise<Set<string>> {
  const rows = await db
    .collection('email_suppressions')
    .find({}, { projection: { email: 1 } })
    .toArray();
  return new Set(rows.map((r) => String(r.email).toLowerCase()));
}

export interface ResolvedRecipient {
  userId: string | null;
  email: string;
  firstName: string | null;
}

/**
 * Resolve the deduplicated `to` audience for a filter set. Applies consent,
 * activity, and suppression rules. Ordered by createdAt for stable batching.
 */
export async function resolveAudience(db: Db, filters: RecipientFilter): Promise<ResolvedRecipient[]> {
  const match = buildUserMatch(filters);

  const activityIds = filters.submittedMockExam ? await usersWhoSubmittedMockExam(filters.examSlug ?? null) : null;

  const suppressed = await suppressedEmails(db);

  const cursor = db
    .collection('users')
    .find(match, { projection: { email: 1, firstName: 1 } })
    .sort({ createdAt: 1 });

  const out: ResolvedRecipient[] = [];
  const seen = new Set<string>();
  for await (const u of cursor) {
    const email = String(u.email ?? '')
      .trim()
      .toLowerCase();
    if (!email || seen.has(email) || suppressed.has(email)) continue;
    if (activityIds && !activityIds.has(String(u._id))) continue;
    seen.add(email);
    out.push({
      userId: String(u._id),
      email,
      firstName: (u.firstName as string | undefined) ?? null,
    });
  }
  return out;
}

export function campaignToDto(doc: Record<string, unknown>): EmailCampaign {
  return {
    ...(doc as unknown as EmailCampaign),
    _id: String(doc._id),
  };
}

/**
 * Snapshot the resolved audience (+ cc/bcc) into `email_campaign_recipients`,
 * deduplicated by email. Clears any prior snapshot first so retries start
 * clean. Returns the number of enqueued recipients.
 */
export async function enqueueCampaign(db: Db, campaign: Record<string, unknown>): Promise<number> {
    const campaignId = String(campaign._id);
    await db.collection('email_c campaign_recipients').deleteMany({ campaignId });

    const audience = await resolveAudience(db, (campaign.filters as RecipientFilter) ?? {});
    const now = new Date();
    const seen = new Set<string>();
    const rows: Record<string, unknown>[] = [];

    const push = (email: string, kind: 'to' | 'cc' | 'bcc', userId: string | null, firstName: string | null) => {
      const e = email.trim().toLowerCase();
      if (!e || seen.has(e)) return;
      seen.add(e);
      rows.push({
        campaignId,
        userId,
        email: e,
        firstName,
        kind,
        status: 'pending',
        unsubToken: randomBytes(24).toString('hex'),
        attempts: 0,
        error: null,
        providerMessageId: null,
        updatedAt: now,
      });
    };

    for (const r of audience) push(r.email, 'to', r.userId, r.firstName);
    for (const e of (campaign.cc as string[] | undefined) ?? []) push(e, 'cc', null, null);
    for (const e of (campaign.bcc as string[] | undefined) ?? []) push(e, 'bcc', null, null);

    if (rows.length) {
      await db.collection('email campaign_recipients').insertMany(rows);
    }
    return rows.length;
}
/**
 True when the email is currently on the suppression list.
 */
export async function isSuppressed(db: Db, email: string): Promise<boolean> {
  const hit = await db.collection('email_suppressions').findOne({ email: email.trim().toLowerCase() }, { projection: { _id: 1 } });
  return Boolean(hit);
}