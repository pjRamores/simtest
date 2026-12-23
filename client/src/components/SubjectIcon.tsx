export interface SubjectIconProps {
  name: string;
  className?: string;
}

export default function SubjectIcon({ name, className = 'h-5 w-5' }: SubjectIconProps) {
  const n = name.toLowerCase();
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

  if (n.includes('math') || n.includes('quant') || n.includes('num') || n.includes('account')) {
    return (
      <svg {...common}>
        <path d="M5 7h6M8 4v6M14 7h5M5 17l4-4m0 4-4-4M14 15.5h5M14 18.5h5" />
      </svg>
    );
  }
  if (n.includes('sci') || n.includes('bio') || n.includes('chem') || n.includes('phys') || n.includes('nurs')) {
    return (
      <svg {...common}>
        <path d="M9 4h6M10 4v5.5L5.5 18a1.5 1.5 0 0 0 1.35 2.15h10.3A1.5 1.5 0 0 0 18.5 18L14 9.5V4" />
        <path d="M7.5 15h9" />
      </svg>
    );
  }
  if (n.includes('read') || n.includes('comp') || n.includes('lit')) {
    return (
      <svg {...common}>
        <path d="M12 6.5c-2.2-1.4-5.2-1.5-8-.5v12c2.8-1 5.8-.9 8 .5 2.2-1.4 5.2-1.5 8-.5V6c-2.8-1-5.8-.9-8 .5Z" />
        <path d="M12 6.5v12" />
      </svg>
    );
  }
  if (n.includes('lang') || n.includes('eng') || n.includes('verb') || n.includes('fil')) {
    return (
      <svg {...common}>
        <path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-8l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z" />
      </svg>
    );
  }
  if (n.includes('cloud') || n.includes('arch') || n.includes('sec') || n.includes('net')) {
    return (
      <svg {...common}>
        <path d="M7.5 18h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5a3.75 3.75 0 0 0 .5 8.5Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" />
      <path d="M8 8h7M8 12h5" />
    </svg>
  );
}
