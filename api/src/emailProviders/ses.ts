import type { EmailSender, OutboundEmail, SenderIdentity, SendResult } from './types.js';
import { formatFrom } from './types.js';

/**
 * Amazon SES v2 sender. Uses `@aws-sdk/client-sesv2` (imported lazily so the
 * rest of the API is unaffected if the package is missing). Credentials come
 * from the standard AWS environment variables; the region is taken from
 * platform settings (`sesRegion`) or `SES_REGION` / `AWS_REGION`.
 */
export const sesSender: EmailSender = {
  id: 'ses',
  isConfigured() {
    return Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
  },
  async send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult> {
    if (!this.isConfigured()) return { ok: false, error: 'AWS credentials not configured' };
    const region = from.sesRegion || process.env.SES_REGION || process.env.AWS_REGION || 'us-east-1';
    try {
      const { SESv2Client, SendEmailCommand } = await import('@aws-sdk/client-sesv2');
      const client = new SESv2Client({ region });
      const out = await client.send(
        new SendEmailCommand({
          FromEmailAddress: formatFrom(from),
          Destination: { ToAddresses: [msg.to] },
          ...(msg.replyTo ? { ReplyToAddresses: [msg.replyTo] } : {}),
          Content: {
            Simple: {
              Subject: { Data: msg.subject, Charset: 'UTF-8' },
              Body: {
                Html: { Data: msg.html, Charset: 'UTF-8' },
                ...(msg.text ? { Text: { Data: msg.text, Charset: 'UTF-8' } } : {}),
              },
              ...(msg.headers
                ? {
                    Headers: Object.entries(msg.headers).map(([Name, Value]) => ({
                        Name,
                        Value,
                    })),
                  }
                : {}),
            },
          },
        }),
      );
      return { ok: true, providerMessageId: out.MessageId };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'SES send failed' };
    }
  },
};
