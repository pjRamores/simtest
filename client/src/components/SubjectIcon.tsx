/**
 * SubjectIcon renders a small inline-SVG glyph for a subject name.
 *
 * Subject icons stored in exam data are emoji strings; rendered raw they vary
 * by platform and break the site's icon language, so surfaces should render
 * this component (keyed on the subject label) instead of `{meta.icon}`.
 * Unknown subjects fall back to a neutral list glyph.
 */
export default function SubjectIcon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    'aria-hidden': true,
    className,
  } as const;
  switch (name.trim().toLowerCase()) {
    case 'mathematics':
    case 'math':
      return (
        <svg {...common}>
          <path d="M18 4H6l6 8-6 8h12" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'science':
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v5l-5.5 9.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3.5L14 8V3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.5 15h9" strokeLinecap="round" />
        </svg>
      );
    case 'reading comprehension':
    case 'reading':
      return (
        <svg {...common}>
          <path d="M12 6c-2-1.5-5-2-8-2v13c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v13" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 5h16M4 12h16M4 19h10" strokeLinecap="round" />
        </svg>
      );
  }
}
