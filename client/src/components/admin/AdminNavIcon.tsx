export type AdminIconName =
  | 'grid'
  | 'chart'
  | 'layers'
  | 'swap'
  | 'image'
  | 'book'
  | 'help'
  | 'check'
  | 'chat'
  | 'play'
  | 'flag'
  | 'users'
  | 'clock'
  | 'mega'
  | 'sliders'
  | 'target'
  | 'key'
  | 'trophy'
  | 'card'
  | 'inbox'
  | 'toggle'
  | 'ticket'
  | 'lock'
  | 'activity'
  | 'list'
  | 'shield'
  | 'doc'
  | 'pen'
  | 'mail'
  | 'search'
  | 'layout'
  | 'calendar'
  | 'stop';

export interface AdminNavIconProps {
  name: AdminIconName;
  className?: string;
}

export default function AdminNavIcon({ name, className = 'h-4 w-4' }: AdminNavIconProps) {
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
    case 'chart':
      return (
        <svg {...common}>
          <path d="M4 19V11M10 19V5M16 19v-7M21 19H3" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z" />
          <path d="m4 12.5 8 4.5 8-4.5M4 16.5l8 4.5 8-4.5" />
        </svg>
      );
    case 'swap':
      return (
        <svg {...common}>
          <path d="M7 7h11l-3-3M17 17H6l3 3" />
        </svg>
      );
    case 'image':
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m4 16 4.5-4.5L13 16l3-3 4 4" />
        </svg>
      );
    case 'book':
      return (
        <svg {...common}>
          <path d="M12 6.5c-2.2-1.4-5.2-1.5-8-.5v12c2.8-1 5.8-.9 8 .5 2.2-1.4 5.2-1.5 8-.5V6c-2.8-1-5.8-.9-8 .5Z" />
          <path d="M12 6.5v12" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M9.75 9.5a2.25 2.25 0 1 1 3.7 1.72c-.7.57-1.45 1-1.45 2.03M12 16.75h.01" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m10 8.5 6 3.5-6 3.5v-7Z" />
        </svg>
      );
    case 'flag':
      return (
        <svg {...common}>
          <path d="M5 4v16M5 5h11l-2 4 2 4H5" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9.5" cy="8.5" r="3" />
          <path d="M4 18.5c0-2.8 2.5-4.5 5.5-4.5s5.5 1.7 5.5 4.5M16.5 6.5a2.5 2.5 0 0 1 0 5M20 18.5c0-2.2-1.4-3.7-3.5-4.2" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </svg>
      );
    case 'mega':
      return (
        <svg {...common}>
          <path d="M4 11v2a1 1 0 0 0 1 1h2l4 4v-12l-4 4H5a1 1 0 0 0-1 1ZM15 8.5a4.5 4.5 0 0 1 0 7" />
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
    case 'target':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'key':
      return (
        <svg {...common}>
          <circle cx="8" cy="12" r="3.5" />
          <path d="M11.5 12H20M17 12v3M20 12v2.5" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8" />
        </svg>
      );
    case 'card':
      return (
        <svg {...common}>
          <rect x="3.5" y="6" width="17" height="12" rx="2" />
          <path d="M3.5 10h17" />
        </svg>
      );
    case 'inbox':
      return (
        <svg {...common}>
          <path d="M4 12h4l2 3h4l2-3h4M5.5 5h13L20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6l1.5-7Z" />
        </svg>
      );
    case 'toggle':
      return (
        <svg {...common}>
          <rect x="3" y="7" width="18" height="10" rx="5" />
          <circle cx="16" cy="12" r="2.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'ticket':
      return (
        <svg {...common}>
          <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
        </svg>
      );
    case 'activity':
      return (
        <svg {...common}>
          <path d="M3 12h4l3-7 4 14 3-7h4" />
        </svg>
      );
    case 'list':
      return (
        <svg {...common}>
          <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        </svg>
      );
    case 'doc':
      return (
        <svg {...common}>
          <path d="M7 4h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z" />
          <path d="M14 4v4h4M9 13h6M9 17h4" />
        </svg>
      );
    case 'pen':
      return (
        <svg {...common}>
          <path d="M14.5 5.5 18.5 9.5 9 19H5v-4l9.5-9.5Z" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...common}>
          <rect x="3.5" y="6" width="17" height="12" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case 'search':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      );
    case 'layout':
      return (
        <svg {...common}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M3.5 9.5h17M9.5 9.5v10" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
          <path d="M3.5 10h17M8 3.5v4M16 3.5v4" />
        </svg>
      );
    case 'stop':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </svg>
      );
  }
}
