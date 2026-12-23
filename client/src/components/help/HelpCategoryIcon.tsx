export interface HelpCategoryIconProps {
  category: string;
  icon?: string;
  className?: string;
}

export default function HelpCategoryIcon({ category, className = 'h-6 w-6' }: HelpCategoryIconProps) {
  const c = category.toLowerCase();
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

  if (c.includes('start') || c.includes('onboard')) {
    return (
      <svg {...common}>
        <path d="m13 2-8.5 11.5H11L10 22l8.5-11.5H12L13 2Z" />
      </svg>
    );
  }
  if (c.includes('exam') || c.includes('test')) {
    return (
      <svg {...common}>
        <rect x="5" y="4" width="14" height="16" rx="2" />
        <path d="M9 9h6M9 13h6M9 17h4" />
      </svg>
    );
  }
  if (c.includes('account') || c.includes('auth') || c.includes('sec')) {
    return (
      <svg {...common}>
        <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      </svg>
    );
  }
  if (c.includes('bill') || c.includes('pay') || c.includes('sub')) {
    return (
      <svg {...common}>
        <rect x="3.5" y="6" width="17" height="12" rx="2" />
        <path d="M3.5 10h17" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.75 9.5a2.25 2.25 0 1 1 3.7 1.72c-.7.57-1.45 1-1.45 2.03M12 16.75h.01" />
    </svg>
  );
}
