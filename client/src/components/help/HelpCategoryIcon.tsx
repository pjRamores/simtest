/**
 * Distinct stroke-SVG glyph per help category. The help API sends an `icon`
 * key per category (see HELP_CATEGORIES server-side); the help center maps
 * it here instead of rendering one generic book glyph for every card.
 * Unknown keys fall back to the book glyph so new categories never render
 * an empty slot.
 */
const GLYPHS: Record<string, JSX.Element> = {
  rocket: (
    <g>
      <path d="M12 15c5-4 7-8.5 7-13-4.5 0-9 2-13 7l6 6z" strokeLinejoin="round" />
      <circle cx="15" cy="9" r="1.6" />
      <path d="M6 15c-1.5 1-2.5 3-3 5 2-.5 4-1.5 5-3M9 12l-4 4M12 9l4-4" strokeLinecap="round" />
      <path d="M7 19c.5 1.5 1.5 2.7 3 3.5" strokeLinecap="round" />
    </g>
  ),
  'clipboard-list': (
    <g>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <rect x="9" y="2.5" width="6" height="3.5" rx="1" />
      <path d="M9 11h6M9 15h6M9 19h4" strokeLinecap="round" />
    </g>
  ),
  target: (
    <g>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </g>
  ),
  trophy: (
    <g>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7 6H4a1 1 0 0 0-1 1c0 2.5 2 4 4 4M17 6h3a1 1 0 0 1 1 1c0 2.5-2 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  calendar: (
    <g>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
      <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5" strokeLinecap="round" />
      <path d="M7.5 13.5h3M7.5 17h6" strokeLinecap="round" />
    </g>
  ),
  'book-open': (
    <g>
      <path d="M12 6c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v13" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  settings: (
    <g>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" strokeLinecap="round" />
    </g>
  ),
  'credit-card': (
    <g>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M2.5 9.5h19M6 15h4" strokeLinecap="round" />
    </g>
  ),
  wrench: (
    <g>
      <path d="M14.5 6.5a4 4 0 0 0-5.6 4.9L3 17.3V21h3.7l5.9-5.9a4 4 0 0 0 4.9-5.6l-2.8 2.8-2.5-.7-.7-2.5 3-2.6z" strokeLinejoin="round" />
    </g>
  ),
};

const FALLBACK = GLYPHS['book-open']!;

/** Stable category slugs to glyph keys (the API `icon` field carries emoji
 *  from seeded data, so slugs are the reliable contract). */
const CATEGORY_GLYPH: Record<string, string> = {
  'getting-started': 'rocket',
  'practice-test': 'clipboard-list',
  'mock-exam': 'target',
  gamification: 'trophy',
  'study-plan': 'calendar',
  account: 'settings',
  payment: 'credit-card',
  troubleshooting: 'wrench',
};

export default function HelpCategoryIcon({
  category,
  icon,
  className = 'h-8 w-8',
}: {
  category?: string | null;
  icon?: string | null;
  className?: string;
}) {
  const key = (category && CATEGORY_GLYPH[category]) || (icon && GLYPHS[icon] ? icon : null);
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className={className}>
      {(key && GLYPHS[key]) || FALLBACK}
    </svg>
  );
}
