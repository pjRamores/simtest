import type { ReactNode } from 'react';

const VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-800',
  danger: 'bg-rose-50 text-rose-700',
  info: 'bg-sky-50 text-sky-700',
  violet: 'bg-indigo-50 text-indigo-700',
} as const;

export type BadgeVariant = keyof typeof VARIANTS;

export default function Badge({ children, variant = 'neutral' }: { children: ReactNode; variant?: BadgeVariant }) {
  return (
    <span className={`inline-flex w-fit items-center whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${VARIANTS[variant]}`}>
      {children}
    </span>
  );
}
