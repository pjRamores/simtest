/**
 * Email-provider abstraction for marketing campaigns.
 *
 * Each provider implements {@link EmailSender}. Secret credentials are read
 * from environment variables; non-secret config (from address/name, SES
 * region) is passed in from platform settings. Providers that require optional
 * SDKs (`@aws-sdk/client-sesv2`, `nodemailer`) import them lazily so the rest
 * of the API keeps working even when those packages are absent.
 */

import type { EmailProviderId } from '@simtest/shared';

export interface OutboundEmail {
    to: string;
    subject: string;
    html: string;
    text?: string;
    replyTo?: string;
    /** Custom headers (e.g. List-Unsubscribe). */
    headers?: Record<string, string>;
}

export interface SendResult {
    ok: boolean;
    providerMessageId?: string;
    error?: string;
}

export interface SenderIdentity {
    fromName: string;
    fromAddress: string;
    sesRegion?: string;
}

export interface EmailSender {
    readonly id: EmailProviderId;
    /** True when the required secret env vars are present. */
    isConfigured(): boolean;
    send(msg: OutboundEmail, from: SenderIdentity): Promise<SendResult>;
}

export function formatFrom(from: SenderIdentity): string {
    return `${from.fromName} <${from.fromAddress}>`;
}
