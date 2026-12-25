import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: ReactNode;
  hint?: string;
  trend?: { direction: 'up' | 'down' | 'flat'; label: string };
  icon?: ReactNode;
  accent?: 'violet' | 'indigo' | 'emerald' | 'amber' | 'rose';
}

const ACCENTS = {
  violet: 'bg-indigo-50 text-indigo-600',
  indigo: 'bg-sky-50 text-sky-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  amber: 'bg-amber-50 text-amber-600',
  rose: 'bg-rose-50 text-rose-600',
};

export default function StatCard({ label, value, hint, trend, icon, accent = 'indigo' }: Props) {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        {icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${ACCENTS[accent]}`} aria-hidden>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-[26px] font-bold leading-none tracking-tight text-slate-900 tabular-nums">
        {value}
      </p>
      {(trend || hint) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
          {trend && (
            <span
              className={`font-medium tabular-nums ${
                trend.direction === 'up'
                  ? 'text-emerald-700'
                  : trend.direction === 'down'
                    ? 'text-rose-700'
                    : 'text-slate-500'
              }`}
            >
              {trend.direction === 'up' ? '↑' : trend.direction === 'down' ? '↓' : '–'} {trend.label}
            </span>
          )}
          {trend && hint && (
            <span className="text-slate-300" aria-hidden>
              ·
            </span>
          )}
          {hint && <span className="tabular-nums">{hint}</span>}
        </div>
      )}
    </div>
  );
}
