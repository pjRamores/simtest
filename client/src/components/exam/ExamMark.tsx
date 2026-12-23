export type ExamMarkKey = 'cloud' | 'code' | 'medical' | 'law' | 'education' | 'shield' | 'language' | 'finance' | 'book';

export function examMarkKey(slug: string): ExamMarkKey | null {
  const s = slug.toLowerCase();
  if (s.includes('aws') || s.includes('azure') || s.includes('gcp') || s.includes('oci') || s.includes('cloud') || s.includes('cncf') || s.includes('terraform')) {
    return 'cloud';
  }
  if (s.includes('java') || s.includes('sql') || s.includes('css') || s.includes('comptia') || s.includes('cisco') || s.includes('databricks') || s.includes('nvidia') || s.includes('ibm')) {
    return 'code';
  }
  if (s.includes('nle') || s.includes('nmat')) return 'medical';
  if (s.includes('bar') || s.includes('lae')) return 'law';
  if (s.includes('let') || s.includes('upcat') || s.includes('acet') || s.includes('dlsucet') || s.includes('ustet') || s.includes('pupcet') || s.includes('dost') || s.includes('pshs') || s.includes('qcshs') || s.includes('masci')) {
    return 'education';
  }
  if (s.includes('napolcom') || s.includes('pma') || s.includes('bfp') || s.includes('bjmp') || s.includes('csc') || s.includes('cse') || s.includes('cle')) {
    return 'shield';
  }
  if (s.includes('ielts') || s.includes('toefl') || s.includes('toeic') || s.includes('jlpt') || s.includes('hsk') || s.includes('topik')) {
    return 'language';
  }
  if (s.includes('cpale') || s.includes('bookkeeping')) return 'finance';
  return 'book';
}

export interface ExamMarkProps {
  slug: string;
  className?: string;
}

export default function ExamMark({ slug, className = 'h-5 w-5' }: ExamMarkProps) {
  const key = examMarkKey(slug);
  const common = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true,
  };

  switch (key) {
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M7.5 18h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5a3.75 3.75 0 0 0 .5 8.5Z" />
        </svg>
      );
    case 'code':
      return (
        <svg {...common}>
          <path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" />
        </svg>
      );
    case 'medical':
      return (
        <svg {...common}>
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'law':
      return (
        <svg {...common}>
          <path d="M12 4v16M7 8h10M7 8l-2 5h4l-2-5ZM17 8l-2 5h4l-2-5ZM8 20h8" />
        </svg>
      );
    case 'education':
      return (
        <svg {...common}>
          <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5Z" />
          <path d="M7 11.5v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-4" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        </svg>
      );
    case 'language':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c2.5 2.4 3.5 5.4 3.5 8.5S14.5 18.1 12 20.5c-2.5-2.4-3.5-5.4-3.5-8.5S9.5 5.9 12 3.5Z" />
        </svg>
      );
    case 'finance':
      return (
        <svg {...common}>
          <path d="M5 19h14M7 16v-5M12 16V7M17 16v-8" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19v16H6.5A2.5 2.5 0 0 1 4 17.5v-11Z" />
          <path d="M8 8h7M8 12h5" />
        </svg>
      );
  }
}
