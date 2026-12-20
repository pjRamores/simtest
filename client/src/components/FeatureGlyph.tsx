/**
 * Decorative glyphs cycled across marketing feature cards. Feature icons in
 * exam/CMS data are free-form emoji strings, so cards render this index-based
 * SVG set instead of raw data glyphs.
 */
export default function FeatureGlyph({ index }: { index: number }) {
  const glyphs = [
    <g key="timer"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" /></g>,
    <path key="bolt" d="M13 2 4 14h6l-1 8 9-12h6l1-8z" strokeLinejoin="round" />,
    <path key="chart" d="M5 20v-6M11 20V6M17 20v-9" strokeLinecap="round" />,
    <g key="target"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></g>,
  ];
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-8 w-8">
      {glyphs[index % glyphs.length]}
    </svg>
  );
}
