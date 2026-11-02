import { describe, expect, it } from 'vitest';
import { parseCampaignBody } from '../src/emailCampaigns.js';
import { applyTokens, markdownToHtml, renderCampaignHtml, buildUnsubscribeUrl } from '../src/emailCampaignRender.js';

describe('parseCampaignBody', () => {
    const base = {
        name: 'Launch',
        subject: 'We launched',
        provider: 'resend',
        content: { format: 'markdown', body: 'Hello {{firstName}}' },
    };

    it('accepts a valid payload and normalises filters', () => {
        const r = parseCampaignBody({
            ...base,
            cc: 'a@x.com, bad, b@x.com',
            filters: { submittedMockExam: true, examSlug: 'upcat', role: 'reviewee' },
        });
        expect(r.ok).toBe(true);
        if (!r.ok) return;
        expect(r.value.cc).toEqual(['a@x.com', 'b@x.com']);
        expect(r.value.filters.submittedMockExam).toBe(true);
        expect(r.value.filters.examSlug).toBe('upcat');
        expect(r.value.filters.role).toBe('reviewee');
        // onlyActive defaults to true when unspecified.
        expect(r.value.filters.onlyActive).toBe(true);
    });

    it('rejects missing subject', () => {
        const r = parseCampaignBody({ ...base, subject: '' });
        expect(r.ok).toBe(false);
    });

    it('rejects an unknown provider', () => {
        const r = parseCampaignBody({ ...base, provider: 'nope' });
        expect(r.ok).toBe(false);
    });

    it('rejects empty content', () => {
        const r = parseCampaignBody({ ...base, content: { format: 'markdown', body: ' ' } });
        expect(r.ok).toBe(false);
    });
});

describe('email rendering', () => {
    it('substitutes personalization tokens', () => {
        const out = applyTokens('Hi ${firstName} ({{email}})', {
            firstName: 'Ana',
            email: 'ana@x.com',
            unsubscribeUrl: 'https://x/u',
        });
        expect(out).toBe('Hi Ana (ana@x.com)');
    });

    it("falls back to 'there' when firstName is missing", () => {
        const out = applyTokens('Hi ${first，名}', {
            firstName: null,
            email: 'a@x.com',
            unsubscribeUrl: 'https://x/u',
        });
        expect(out).toBe('Hi there');
    });

    it('renders markdown headings and lists', () => {
        const html = markdownToHtml('## Title\n- one\n- two');
        expect(html).toContain('<h3');
        expect(html).toContain('<li');
    });

    it('always embeds the unsubscribe URL in the shell', () => {
        const url = buildUnsubscribeUrl('tok123');
        const html = renderCampaignHtml('Hello', 'markdown', {
            firstName: 'A',
            email: 'a@x.com',
            unsubscribeUrl: url,
        });
        expect(html).toContain(url);
        expect(html.toLowerCase()).toContain('unsubscribe');
    });
});
