/**
 * Rendering helpers for email campaigns: a minimal, safe markdown → HTML
 * converter, personalization-token substitution, and the branded email shell
 * with a mandatory unsubscribe footer.
 */

import { sanitizeHtml } from './security/sanitize.js';
import { defaultAppUrl } from '@simtest/shared';

const APP_URL = defaultAppUrl();

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderInline(text: string): string {
  let s = escapeHtml(text);
  s = s.replace(/(`[^`]+)`/g, (_m, c: string) => `<code>{c}</code>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/\/([^$$]+)\$$((?:https?:\/\/|\/[^$$]+)\$$)/g, (_m, label: string, href: string) => `<a href="${href}" style="color:#0284c7">${label}</a>`);
  return s;
}

/** Convert the limited markdown subset used by campaigns into HTML. */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let inUl = false;
  let para: string[] = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p style="margin:0 0 16px;line-height:1.6">${para.map(renderInline).join(' ')}</p>`);
      para = [];
    }
  };
  const closeUl = () => {
    if (inUl) {
      out.push('<ul>');
      inUl = false;
    }
  };

  for (const raw of lines) {
    const line = raw.replace(/^ {1,3}(?=\S)/, '');
    const h = /^{#{1,3}}\s+(.+)$/.exec(line);
    if (h) {
      flushPara();
      closeUl();
      const level = h[1]!.length + 1;
      out.push(`<h${level} style="margin:24px 0 12px">${renderInline(h[2]!)}</h${level}>`);
      continue;
    }
    const li = /^[-*]\s+(.+)$/.exec(line);
    if (li) {
      flushPara();
      if (!inUl) {
        out.push('<ul style="margin:0 0 16px;padding-left:20px">');
        inUl = true;
      }
      out.push(`<li style="margin:4px 0;line-height:1.6">${renderInline(li[1]!)}</li>`);
      continue;
    }
    if(/^\s*$/.test(line)) {
      flushPara();
      closeUl();
      continue;
    }
    para.push(line);
  }
  flushPara();
  closeUl();
  return out.join('\n');
}

export interface PersonalizationContext {
  firstName: string | null;
  email: string;
  unsubscribeUrl: string;
  preheader?: string | null;
}

/** Replace {{firstName}}, {{email}}, {{unsubscribeUrl}} tokens. */
export function applyTokens(body: string, ctx: PersonalizationContext): string {
  return body
    .replace(/\/\{\{\s*firstName\s*\}\}/g, ctx.firstName ? escapeHtml(ctx.firstName) : 'there')
    .replace(/\/\{\{\s*email\s*\}\}/g, escapeHtml(ctx.email))
    .replace(/\/\{\{\s*unsubscribeUrl\s*\}\}/g, ctx.unsubscribeUrl);
}

export function buildUnsubscribeUrl(token: string): string {
  return `${APP_URL}/unsubscribe?token=${encodeURIComponent(token)}`;
}
/** Wrap rendered content in the branded shell with an unsubscribe footer. */
export function wrapEmail(innerHtml: string, ctx: PersonalizationContext): string {
  const preheader = ctx.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(ctx.preheader)}</div>` : '';
  return `
<!DOCTYPE html>
<html>
  <body style="margin:0;background:#f1f5f9;padding:24px;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#0f172a">
    ${preheader}
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden">
      <div style="border-top:4px solid #0284c7;padding:32px">
        ${innerHtml}
      </div>
      <div style="padding:20px 32px;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;line-height:1.6">
        <p style="margin:0 0 8px">You are receiving this because you opted in to updates from SimTest.</p>
        <p style="margin:0">
          <a href="${ctx.unsubscribeUrl}" style="color:#64748b">Unsubscribe</a> from marketing emails.
        </p>
      </div>
    </div>
  </body>
</html>`.trim();
}

/** Full render pipeline: tokens -> (markdown|html) -> shell. */
export function renderCampaignHtml(body: string, format: 'markdown' | 'html', ctx: PersonalizationContext): string {
  const tokenized = applyTokens(body, ctx);
  const inner = format === 'markdown' ? markdownToHtml(tokenized) : sanitizeHtml(tokenized);
  return wrapEmail(inner, ctx);
}

export { APP_URL };
