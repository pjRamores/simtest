describe('MathText inline mode', () => {
  it('does not wrap content in a block paragraph', () => {
    const html = render('**choice** text', true);
    expect(html.startsWith('<span>')).toBe(true);
    expect(html).not.toContain('<p');
    expect(html).toContain('<strong>');
  });

  it('renders block paragraphs by default', () => {
    const html = render('a paragraph');
    expect(html).toContain('<p');
  });
});

describe('MathText security', () => {
  it('does not render raw HTML elements', () => {
    const html = render('<img src=x onerror="steal()">');
    expect(html).not.toContain('<img');
  });

  it('adds safe rel/target to links', () => {
    const html = render('[link](https://example.com)');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('target="_blank"');
  });
});
