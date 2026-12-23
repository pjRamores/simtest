export type NavMenuIconName = 'grid' | 'user' | 'trophy' | 'book' | 'chart' | 'sliders' | 'help' | 'shield' | 'logout';

export interface NavMenuIconProps {
  name: NavMenuIconName;
  className?: string;
}

export default function NavMenuIcon({ name, className = 'h-4 w-4 text-slate-500' }: NavMenuIconProps) {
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

  switch (name) {
    case 'grid':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="7" height="7" rx="1.5" />
          <rect x="13" y="4" width="7" height="7" rx="1.5" />
          <rect x="4" y="13" width="7" height="7" rx="1.5" />
          <rect x="13" y="13" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'user':
      return (
        <svg {...common}>
          <circle cx="12" cy="8.5" r="3.5" />
          <path d="M5 19.5c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M12 6.5c-2.2-1.4-5.2-1.5-8-.5v12c2.8-1 5.8-.9 8 .5 2.2-1.4 5.2-1.5 8-.5V6c-2.8-1-5.8-.9-8 .5Z" />
          <path d="M12 6.5v12" />
        </svg>
      );
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 19V11M10 19V5M16 19v-7M21 19H3" />
        </svg>
      );
    case 'sliders':
      return (
        <svg {...common}>
          <path d="M4 7h10M18 7h2M4 12h4M12 12h8M4 17h12M20 17h0" />
          <circle cx="16" cy="7" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="17" r="2" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9.75 9.5a2.25 2.25 0 1 1 3.7 1.72c-.7.57-1.45 1-1.45 2.03M12 16.75h.01" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4M14 16l4-4-4-4M18 12H9" />
        </svg>
      );
  }
}
