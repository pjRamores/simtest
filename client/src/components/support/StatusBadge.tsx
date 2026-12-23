export interface StatusBadgeProps {
  label: string;
  color?: string;
  className?: string;
}

const COLOR_MAP: Record<string, string> = {
  green: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  emerald: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  blue: 'text-sky-700 bg-sky-50 border-sky-200',
  sky: 'text-sky-700 bg-sky-50 border-sky-200',
  amber: 'text-amber-800 bg-amber-50 border-amber-200',
  yellow: 'text-amber-800 bg-amber-50 border-amber-200',
  red: 'text-rose-700 bg-rose-50 border-rose-200',
  rose: 'text-rose-700 bg-rose-50 border-rose-200',
  gray: 'text-slate-600 bg-slate-100 border-slate-200',
  slate: 'text-slate-600 bg-slate-100 border-slate-200',
};

export default function StatusBadge({ label, color = 'slate', className = '' }: StatusBadgeProps) {
  const tone = COLOR_MAP[color] ?? COLOR_MAP.slate;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${tone} ${className}`}>
      {label}
    </span>
  );
}
