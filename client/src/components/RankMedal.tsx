/**
 * Rank badge for leaderboard rows. Ranks 1-3 render as metallic circles
 * (replaces medal-emoji text glyphs); all other ranks render the plain number.
 */
export default function RankMedal({ rank }: { rank: number }) {
  const medalClass =
    rank === 1
      ? 'bg-amber-400 text-white'
      : rank === 2
        ? 'bg-slate-300 text-slate-700'
        : rank === 3
          ? 'bg-amber-700 text-white'
          : null;
  if (!medalClass) return <>{rank}</>;
  return (
    <span
      aria-label={`Rank ${rank}`}
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${medalClass}`}
    >
      {rank}
    </span>
  );
}
