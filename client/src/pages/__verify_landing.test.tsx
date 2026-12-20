import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

vi.mock('@/components/Seo', () => ({ default: () => null }));
vi.mock('@/components/AdSlot', () => ({ default: () => null }));
vi.mock('@/stores/authStore', () => ({
  useAuthStore: () => ({ isAuthenticated: false }),
}));

import LandingPage from './LandingPage';

describe('landing render check', () => {
  it('renders without emoji, gradient headline text, or dead classes', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );
    expect(html).toContain('max-w-7xl');
    expect(html).not.toMatch(/max-w-7x1|text-[0-9]+x1|rounded-2x1|blur-3x1/);
    expect(html).not.toContain('bg-clip-text');
    expect(html).toContain('<details');
    expect(html).toContain('UPCAT');
    for (const ch of html) {
      const cp = ch.codePointAt(0);
      expect(cp < 0x2500 || (cp >= 0x2500 && cp <= 0x257f)).toBe(true);
    }
  });
});
