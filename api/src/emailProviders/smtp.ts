import type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';
import { formatFrom } from './types.js';

/**
 * Generic SMTP sender via `<nodemailer>` (imported lazily). Configured through
 * SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD, with SMTP_SECURE
 * ("true"/"false") controlling TLS. Also works for Amazon SES SMTP endpoints.
 */
export const smtpSender: EmailSender = {
  id: 'smtp',
  isConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT);
  },
  async send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult> {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT);
    if (!host || !port) return { ok: false, error: 'SMTP host/port not configured' };
    try {
      const nodemailer = await import('nodemailer');
      const transport = nodemailer.createTransport({
        host,
        port,
        secure: process.env.SMTP_SECURE === 'true' || port === 465,
        ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? '' } } : {}),
      });
      const info = await transport.sendMail({
        from: formatFrom(from),
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
        ...(msg.text ? { text: msg.text } : {}),
        ...(msg.replyTo ? { replyTo: msg.replyTo } : {}),
        ...(msg.headers ? { headers: msg.headers } : {}),
      });
      return { ok: true, providerMessageId: info.messageId };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'SMTP send failed' };
    }
  },
};
