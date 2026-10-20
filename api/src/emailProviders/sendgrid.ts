import type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';

/**
 * SendGrid v3 Mail Send API via `fetch` (no SDK dependency).
 * https://docs.sendgrid.com/api-reference/mail-send/mail-send
 */

export const sendgridSender: EmailSender = {
  id: 'sendgrid',
  isConfigured() {
    return Boolean(process.env.SENDGRID_API_KEY);
  },
  async send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult> {
    const key = process.env.SENDGRID_API_KEY;
    if (!key) return { ok: false, error: 'SENDGRID_API_KEY not configured' };

    const body = {
      personalizations: [{ to: [{ email: msg.to }] },
      from: { email: from.fromAddress, name: from.fromName },
      ...(msg.replyTo ? { reply_to: { email: msg.replyTo } } : { }),
      subject: msg.subject,
      content: [...(msg.text ? [{ type: 'text/plain', value: msg.text }] : []) , { type: 'text/html', value: msg.html }],
      ...(msg.headers ? { headers: msg.headers } : { }),
    };

    try {
      const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (resp.status >= 200 && resp.status < 300) {
        return { ok: true, providerMessageId: resp.headers.get('x-message-id') ?? undefined };
      }
      const detail = await resp.text().catch(() => '');
      return { ok: false, error: `SendGrid ${resp.status}: ${detail.slice(0, 300)}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'SendGrid send failed' };
    }
  },
};