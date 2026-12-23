export interface RankMedalProps {
  rank: number;
  className?: string;
}

export default function RankMedal({ rank, className = '' }: RankMedalProps) {
  if (rank === 1) {
    return <span className={`font-semibold tabular-nums text-amber-700 ${className}`}>#1</span>;
  }
  if (rank === 2) {
    return <span className={`font-semibold tabular-nums text-slate-600 ${className}`}>#2</span>;
  }
  if (rank === 3) {
    return <span className={`font-semibold tabular-nums text-orange-700 ${className}`}>#3</span>;
  }
  return <span className={`tabular-nums text-slate-500 ${className}`}>#{rank}</span>;
}
