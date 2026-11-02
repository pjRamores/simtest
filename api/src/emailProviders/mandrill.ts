import type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';

/**
 * Mailchimp Transactional (Mandrill) messages/send API via `fetch`.
 * https://mailchimp.com/developer transactional/api/messages/send-new-message/
 */
export const mandrillSender: EmailSender = {
  id: 'mailchimp',
  isConfigured() {
    return Boolean(process.env.MANDRILL_API_KEY);
  },
  async send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult> {
    const key = process.env.MANDRILL_API_KEY;
    if (!key) return { ok: false, error: 'MANDRILL_API_KEY not configured' };

    const body = {
      key,
      message: {
        html: msg.html,
        ...(msg.text ? { text: msg.text } : { }),
        subject: msg.subject,
        from_email: from.fromAddress,
        from_name: from.fromName,
        to: [{ email: msg.to, type: 'to' }],
        headers: {
            ...(msg.replyTo ? { 'Reply-To': msg.replyTo } : { }),
            ...(msg.headers ? { }: { }),
        },
      },
    };

    try {
      const resp = await fetch('https://mandrillapp.com/api/1.0/messages/send.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        });
      const data = (await resp.json().catch(() => null)) as Array<{ status?: string; _id?: string; reject_reason?: string }> | { message?: string } | null;

      if (!resp.ok || !Array.isArray(data)) {
        const message = (data && !Array.isArray(data) && data.message) || `Mandrill ${resp.status}`;
        return { ok: false, error: message };
      }
      const first = data[0];
      if (first && (first.status === 'sent' || first.status === 'queued' || first.status === 'scheduled')) {
        return { ok: true, providerMessageId: first._id };
      }
      return { ok: false, error: first?.reject_reason || first?.status || 'Mandrill rejected' };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Mandrill send failed' };
    }
  },
};
