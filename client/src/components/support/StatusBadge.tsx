/**
 * Support-ticket status pill. Colors must be static class strings — Tailwind
 * cannot generate `bg-${color}-50` interpolations, so the old dynamic badges
 * rendered with no background at all.
 */
const CLASSES: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-700',
  amber: 'bg-amber-50 text-amber-700',
  purple: 'bg-purple-50 text-purple-700',
  green: 'bg-green-50 text-green-700',
  slate: 'bg-slate-100 text-slate-700',
};

export default function StatusBadge({ label, color }: { label: string; color: string }) {
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${CLASSES[color] ?? CLASSES.slate}`}>
      {label}
    </span>
  );
}
