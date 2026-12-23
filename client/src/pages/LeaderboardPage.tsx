/**
 * Phase 12 — Global leaderboard page.
 */
import { useCallback, useEffect, useState } from 'react';
import { LEADERBOARD_SCOPES, type LeaderboardEntry, type LeaderboardResponse, type LeaderboardScope } from '@simtest/shared';
import { gamificationApi } from '@/lib/gamificationApi';
import { useExam } from '@/contexts/ExamContext';
import { useToastStore } from '@/stores/toastStore';
import Spinner from '@/components/Spinner';
import Seo from '@/components/Seo';
import RankMedal from '@/components/RankMedal';

const SCOPE_LABEL: Record<LeaderboardScope, string> = {
  weekly: 'This Week',
  monthly: 'This Month',
  all_time: 'All Time',
};
export default function LeaderboardPage() {
  const exam = useExam();
  const addToast = useToastStore(s => s.addToast);
  const [scope, setScope] = useState<LeaderboardScope>('weekly');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<LeaderboardResponse | null>(null);

  const load = useCallback(
    async (s: LeaderboardScope) => {
      setLoading(true);
      try {
        const res = await gamificationApi.leaderboard(s);
        setData(res);
      } catch {
        addToast('error', 'Failed to load leaderboard.');
      } finally {
        setLoading(false);
      }
    },
    [addToast],
  );

  useEffect(() => {
    void load(scope);
  }, [load, scope]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Seo
        title={`${exam.shortName} Leaderboard | SimTest`}
        description={`See who's leading the ${exam.shortName} rankings. Compare your XP with other reviewees and climb the ranks.`}
        bare
      />
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-slate-900">{exam.shortName} Leaderboard</h1>
        <p className="mt-1 text-sm text-slate-600">Rankings are specific to the {exam.fullExamName} – see how you stack up against other reviewees.</p>
      </header>

      <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
        {LEADERBOARD_SCOPES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${scope === s ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-50'}`}
          >
            {SCOPE_LABEL[s]}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            {data.entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">No entries yet – be the first to earn XP this period!</div>
            ) : (
              <table className="min-w-full">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2 text-left">Rank</th>
                    <th className="px-4 py-2 text-left">Reviewee</th>
                    <th className="px-4 py-2 text-right">Level</th>
                    <th className="px-4 py-2 text-right">XP</th>
                    <th className="px-4 py-2 text-right">
                      <span className="inline-flex items-center gap-1">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-4 w-4">
                          <path d="M12 22c4.4 0 7.5-3 7.5-7 0-3-2-5.5-3.5-7C14.5 6.5 13 5 13 2c-3 2-5 4.5-5 7-1-.5-1.8-1.3-2.3-2.3C4.6 8.4 4.5 10 4.5 11.5 4.5 17 7.6 22 12 22z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="sr-only">Streak</span>
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {data.entries.map((e: LeaderboardEntry) => (
                    <LeaderboardRow key={e.userId} entry={e} />
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {data.currentUser && !data.entries.some((e: LeaderboardEntry) => e.isCurrentUser) && (
            <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-sky-700">Your position</div>
              <div className="mt-2 grid grid-cols-5 items-center text-sm">
                <span className="font-mono font-bold text-sky-900">#{data.currentUser.rank}</span>
                <span className="col-span-2 text-slate-700">{data.currentUser.displayName}</span>
                <span className="text-right font-medium text-slate-700">Lv {data.currentUser.level}</span>
                <span className="text-right font-mono text-sky-700">{data.currentUser.xp.toLocaleString()}</span>
              </div>
            </div>
          )}

          <p className="mt-4 text-center text-xs text-slate-400">Updated {new Date(data.generatedAt).toLocaleString()}</p>
        </>
      )}
    </div>
  );
}
function LeaderboardRow({ entry }: { entry: LeaderboardEntry }) {
  return (
    <tr className={entry.isCurrentUser ? 'bg-sky-50 font-semibold' : 'hover:bg-slate-50'}>
      <td className="px-4 py-3 font-mono"><RankMedal rank={entry.rank} /></td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">{entry.avatarInitials}</div>
          <div>
            <div className="text-slate-900">{entry.displayName}</div>
            <div className="text-[11px] text-slate-500">{entry.title}</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-right">{entry.level}</td>
      <td className="px-4 py-3 text-right font-mono text-sky-700">{entry.xp.toLocaleString()}</td>
      <td className="px-4 py-3 text-right">{entry.streak}</td>
    </tr>
  );
}
