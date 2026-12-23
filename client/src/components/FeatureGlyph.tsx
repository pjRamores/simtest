export interface FeatureGlyphProps {
  index: number;
  className?: string;
}

export default function FeatureGlyph({ index, className = 'h-6 w-6' }: FeatureGlyphProps) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (index % 4) {
    case 0:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case 1:
      return (
        <svg {...common}>
          <path d="M9 12.5 11.2 14.7 15.5 10" />
          <rect x="4" y="4" width="16" height="16" rx="3" />
        </svg>
      );
    case 2:
      return (
        <svg {...common}>
          <path d="M4 20V11M10 20V5M16 20v-7M22 20H2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M12 6.5c-2.2-1.4-5.2-1.5-8-.5v12c2.8-1 5.8-.9 8 .5 2.2-1.4 5.2-1.5 8-.5V6c-2.8-1-5.8-.9-8 .5Z" />
          <path d="M12 6.5V18.5" />
        </svg>
      );
  }
}
