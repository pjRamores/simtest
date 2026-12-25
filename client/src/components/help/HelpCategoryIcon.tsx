export interface HelpCategoryIconProps {
  category: string;
  icon?: string;
  className?: string;
}

/**
 * Renders a distinct, consistent 24x24 line icon for every help center category.
 * Matches exact slugs first, then tolerant keyword fallbacks (including legacy
 * typo variants in static snapshots) so no two visible category cards share an icon.
 */
export default function HelpCategoryIcon({ category, className = 'h-6 w-6' }: HelpCategoryIconProps) {
  const c = category.trim().toLowerCase().replace(/[_\s]+/g, '-');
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

  // Getting Started — rocket
  if (c === 'getting-started' || c.includes('start') || c.includes('onboard')) {
    return (
      <svg {...common}>
        <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
        <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
        <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
        <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
      </svg>
    );
  }

  // Practice Tests — notepad & pencil
  if (c === 'practice-test' || c.includes('practice') || c.includes('drill') || c.includes('quiz')) {
    return (
      <svg {...common}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </svg>
    );
  }

  // Mock Exams — target / bullseye
  if (c === 'mock-exam' || c.includes('mock') || c.includes('exam') || c.includes('simulat')) {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  // Gamification & Progress — trophy
  if (c === 'gamification' || c.includes('gamif') || c.includes('badge') || c.includes('xp') || c.includes('progress')) {
    return (
      <svg {...common}>
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    );
  }

  // Study Plan — calendar
  if (c === 'study-plan' || c.includes('study') || c.includes('plan') || c.includes('schedule') || c.includes('calendar')) {
    return (
      <svg {...common}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
        <path d="m9 16 2 2 4-4" />
      </svg>
    );
  }

  // Account & Settings — user cog / sliders
  if (c === 'account' || c.includes('account') || c.includes('setting') || c.includes('profile') || c.includes('auth')) {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
      </svg>
    );
  }

  // Premium & Payments — credit card
  if (c === 'payment' || c.includes('pay') || c.includes('bill') || c.includes('sub') || c.includes('premium')) {
    return (
      <svg {...common}>
        <rect x="2.5" y="5.5" width="19" height="13" rx="2" />
        <path d="M2.5 10h19" />
        <path d="M7 14.5h3" />
      </svg>
    );
  }

  // Troubleshooting — wrench (includes tolerant match for snapshot typos like trobleshooting / trubleshooting)
  if (
    c === 'troubleshooting' ||
    c.includes('troub') ||
    c.includes('trob') ||
    c.includes('trub') ||
    c.includes('trous') ||
    c.includes('trb') ||
    c.includes('issue') ||
    c.includes('fix') ||
    c.includes('bug')
  ) {
    return (
      <svg {...common}>
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
      </svg>
    );
  }

  // Security / Privacy — lock
  if (c.includes('secur') || c.includes('privac')) {
    return (
      <svg {...common}>
        <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </svg>
    );
  }

  // Support / Contact — message circle
  if (c.includes('support') || c.includes('contact')) {
    return (
      <svg {...common}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
      </svg>
    );
  }

  // Default fallback — question circle
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.25a2.5 2.5 0 0 1 4.86.83c0 1.67-2.36 2.17-2.36 3.42" />
      <path d="M12 17h.01" />
    </svg>
  );
}
