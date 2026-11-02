import { Resend } from 'resend';
import type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';
import { formatFrom } from './types.js';

export const resendSender: EmailSender = {
  id: 'resend',
  isConfigured() {
    return Boolean(process.env.RESEND_API_KEY);
  },
  async send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult> {
    const key = process.env.RESEND_API_KEY;
    if (!key) return { ok: false, error: 'RESEND_API_KEY not configured' };
    try {
      const resend = new Resend(key);
      const { data, error } = await resend.emails.send({
        from: formatFrom(from),
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
        ...(msg.text ? { text: msg.text } : {}),
        ...(msg.replyTo ? { replyTo: msg.replyTo } : {}),
        ...(msg.headers ? { headers: msg.headers } : {}),
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true, providerMessageId: data?.id };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Resend send failed' };
    }
  },
};
