import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import MathText from './MathText';

function render(text: string, inline = false): string {
  return renderToStaticMarkup(createElement(MathText, { children: text, inline }));
}

describe('MathText markdown rendering', () => {
  it('renders bold, italic, inline code and strikethrough', () => {
    const html = render('This is **bold**, *italic*, `code` and ~~gone~~.');
    expect(html).toContain('<strong>');
    expect(html).toContain('font-bold');
    expect(html).toContain('text-gray-900');
    expect(html).toContain('<em>');
    expect(html).toContain('<code>');
    expect(html).toContain('<del>');
    expect(html).not.toContain('**bold**');
  });

  it('renders unordered lists', () => {
    const html = render('- first\n- second\n- third');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>');
  });

  it('renders GFM tables', () => {
    const html = render('| A | B |\n| - | - |\n| 1 | 2 |');
    expect(html).toContain('<table>');
    expect(html).toContain('<th>');
    expect(html).toContain('<td>');
  });
});

describe('MathText math rendering', () => {
  it('renders inline math', () => {
    const html = render('The value is $x^2 + 1$ today.');
    expect(html).toContain('katex');
  });

  it('renders block math', () => {
    const html = render('$$\\int_0^1 x\\,dx$$');
    expect(html).toContain('katex');
  });

  it('renders markdown and math together in one string', () => {
    const html = render('**Solve** for $x$ where $x^2 = 4$.');
    expect(html).toContain('<strong>');
    expect(html).toContain('katex');
  });
});

describe('MathText fixture normalization', () => {
  it('normalizes double-escaped LaTeX commands', () => {
    // Simulates fixture payloads where commands arrive double-escaped.
    const html = render('$\\\\frac{a}{b}$');
    expect(html).toContain('katex');
    // A correctly parsed fraction produces a MathML <mfrac> element.
    expect(html).toContain('mfrac');
  });

  it('decodes escaped newlines into line breaks', () => {
    const html = render('line one\\nline two');
    expect(html).toContain('<br');
  });

  it('auto-wraps standalone TeX without delimiters', () => {
    const html = render('360^\\circ');
    expect(html).toContain('katex');
  });

  it('auto-wraps standalone set notation without delimiters', () => {
    const html = render('\\{-1, 3\\}');
    expect(html).toContain('katex');
  });

  it('repairs dropped outer delimiters leaving raw LaTeX outside math', () => {
    // Author wrote `$x \le -1$ or $x \ge 6$` but dropped the outer `$`,
    // so `\\le`/`\ge` sat outside the math spans and leaked as literal text.
    const html = render('x \\le -1$ or $x \\ge 6');
    // Both inequalities must render as KaTeX with proper operator glyphs.
    const katexSpans = html.match(/class="katex"/g) ?? [];
    expect(katexSpans.length).toBe(2);
    expect(html).toContain('\u2264'); // ≤
    expect(html).toContain('\u2265'); // ≥
    // The connecting word stays as plain text outside the math spans.
    expect(html).toContain('</span> or <span>');
  });

  it('leaves well-formed inline math with surrounding text untouched', () => {
    const html = render('24 $\\text{cm}^2$');
    expect(html).toContain('katex');
    expect(html).toContain('24');
  });
});
