import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '@/components/admin/StatCard';
import AdminNavIcon from '@/components/admin/AdminNavIcon';
import { adminApi } from '@/lib/adminApi';
import { type Difficulty, DIFFICULTY_LABELS } from '@simtest/shared';

type Period = 'week' | 'month' | 'year' | 'all';

interface AnalyticsResp {
  period: Period;
  userMetrics: {
    totalUsers: number;
    verificationRate: number;
    retentionRate: number;
    registrationsByDay: { date: string; count: number }[];
  };
  examMetrics: {
    completionsByDay: { date: string; count: number; averageScore: number | null }[];
    averageScore: number;
    completionRate: number;
    abandonmentRate: number;
    averageTimePerQuestionSec: number;
    averageExamDurationSec: number;
    scoreDistribution: { range: string; count: number }[];
  };
  questionMetrics: {
    hardest: QuestionRow[];
    easiest: QuestionRow[];
    mostUsed: QuestionRow[];
    mostFlagged: QuestionRow[];
    neverUsed: QuestionRow[];
  };
  subjectMetrics: Record<string, Record<string, number>>;
  engagementMetrics: { dau: number; wau: number; mau: number };
  flagsByStatus: Record<string, number>;
}

interface QuestionRow {
  _id: string;
  preview: string;
  subjectArea: string;
  difficulty: string;
  attempts: number;
  accuracy: number;
  flagCount: number;
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Last 7 days',
  month: 'Last 30 days',
  year: 'Last year',
  all: 'All time',
};

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<Period>('month');
  const [data, setData] = useState<AnalyticsResp | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async (targetPeriod: Period) => {
    setLoading(true);
    setErr(null);
    try {
      const d = (await adminApi.analytics(targetPeriod)) as unknown as AnalyticsResp;
      setData(d);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      setErr(msg ?? 'Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(period);
  }, [period, load]);

  return (
    <div className="space-y-8">
      {/* Header + Segmented period selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">Performance &amp; engagement</h2>
          <p className="mt-1 text-sm text-slate-500">
            Examine learner activity, score spread, and question difficulty trends.
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Analytics timeframe"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          {(['week', 'month', 'year', 'all'] as Period[]).map((p) => {
            const active = period === p;
            return (
              <button
                key={p}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setPeriod(p)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {PERIOD_LABELS[p]}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-6" aria-busy="true">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl border border-slate-200/90 bg-white p-5">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton mt-4 h-7 w-16" />
                <div className="skeleton mt-3 h-3 w-24" />
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200/90 bg-white p-6">
            <div className="skeleton h-4 w-36" />
            <div className="skeleton mt-6 h-40 w-full" />
          </div>
        </div>
      ) : err || !data ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6">
          <h3 className="text-sm font-semibold text-rose-900">Unable to load analytics</h3>
          <p className="mt-1 text-sm text-rose-700">{err ?? 'Analytics data is unavailable for this timeframe.'}</p>
          <button
            type="button"
            onClick={() => void load(period)}
            className="mt-4 inline-flex items-center rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-50"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">Engagement</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Daily active (DAU)"
                value={data.engagementMetrics.dau.toLocaleString()}
                hint="last 24 hours"
                icon={<AdminNavIcon name="users" />}
                accent="emerald"
              />
              <StatCard
                label="Weekly active (WAU)"
                value={data.engagementMetrics.wau.toLocaleString()}
                hint="last 7 days"
                icon={<AdminNavIcon name="calendar" />}
                accent="indigo"
              />
              <StatCard
                label="Monthly active (MAU)"
                value={data.engagementMetrics.mau.toLocaleString()}
                hint="last 30 days"
                icon={<AdminNavIcon name="chart" />}
                accent="violet"
              />
              <StatCard
                label="Retention rate"
                value={`${data.userMetrics.retentionRate}%`}
                hint="2+ completed exams"
                icon={<AdminNavIcon name="activity" />}
                accent="amber"
              />
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-500">Exam quality</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Average score"
                value={`${data.examMetrics.averageScore}%`}
                hint={PERIOD_LABELS[period].toLowerCase()}
                icon={<AdminNavIcon name="target" />}
                accent="violet"
              />
              <StatCard
                label="Completion rate"
                value={`${data.examMetrics.completionRate}%`}
                hint="finished exams"
                icon={<AdminNavIcon name="check" />}
                accent="emerald"
              />
              <StatCard
                label="Abandonment rate"
                value={`${data.examMetrics.abandonmentRate}%`}
                hint="exited early"
                icon={<AdminNavIcon name="stop" />}
                accent="rose"
              />
              <StatCard
                label="Avg time / question"
                value={`${data.examMetrics.averageTimePerQuestionSec.toFixed(1)}s`}
                hint="pacing metric"
                icon={<AdminNavIcon name="clock" />}
                accent="indigo"
              />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200/90 bg-white p-6">
            <div className="mb-5">
              <h3 className="font-display text-[15px] font-bold text-slate-900">Score distribution</h3>
              <p className="mt-0.5 text-xs text-slate-500">Number of completed exam sessions by percentage bracket</p>
            </div>
            {data.examMetrics.scoreDistribution.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
                No completed exam scores for this period.
              </div>
            ) : (
              <div className="flex h-48 items-end gap-2 border-b border-slate-200 pb-0 pt-6">
                {data.examMetrics.scoreDistribution.map((b) => {
                  const max = Math.max(...data.examMetrics.scoreDistribution.map((x) => x.count), 1);
                  const h = b.count > 0 ? Math.max((b.count / max) * 100, 4) : 0;
                  return (
                    <div key={b.range} className="group flex h-full flex-1 flex-col items-center justify-end">
                      <span className="mb-1.5 font-mono text-[11px] font-medium text-slate-500 tabular-nums transition-colors group-hover:text-slate-900">
                        {b.count}
                      </span>
                      <div
                        className="w-full max-w-[56px] rounded-t-md bg-primary-500 transition-colors duration-150 group-hover:bg-primary-600"
                        style={{ height: `${h}%` }}
                        title={`${b.range}: ${b.count} exam${b.count === 1 ? '' : 's'}`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
            {data.examMetrics.scoreDistribution.length > 0 && (
              <div className="mt-2 flex gap-2">
                {data.examMetrics.scoreDistribution.map((b) => (
                  <span
                    key={b.range}
                    className="flex-1 truncate text-center font-mono text-[11px] text-slate-500 tabular-nums"
                  >
                    {b.range}
                  </span>
                ))}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="font-display text-[15px] font-bold text-slate-900">Subject × Difficulty</h3>
              <p className="mt-0.5 text-xs text-slate-500">Inventory distribution across question difficulty tiers</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200/70 text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-6 py-3 text-left">Subject</th>
                    <th className="px-4 py-3 text-right">Easy</th>
                    <th className="px-4 py-3 text-right">Medium</th>
                    <th className="px-4 py-3 text-right">Hard</th>
                    <th className="px-4 py-3 text-right">Very Hard</th>
                    <th className="px-6 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.entries(data.subjectMetrics).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                        No subject metrics available yet.
                      </td>
                    </tr>
                  ) : (
                    Object.entries(data.subjectMetrics).map(([subj, byDiff]) => {
                      const easy = byDiff.easy ?? 0;
                      const medium = byDiff.medium ?? 0;
                      const hard = byDiff.hard ?? 0;
                      const veryHard = byDiff.very_hard ?? 0;
                      const total = easy + medium + hard + veryHard;
                      return (
                        <tr key={subj} className="transition-colors hover:bg-slate-50/80">
                          <td className="px-6 py-3 font-medium text-slate-800">{subj}</td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">{easy}</td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">{medium}</td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">{hard}</td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">{veryHard}</td>
                          <td className="px-6 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {total}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
            <QuestionList title="Hardest questions" subtitle="Lowest accuracy rates" rows={data.questionMetrics.hardest} valueLabel="accuracy" valueKey="accuracy" suffix="%" />
            <QuestionList title="Easiest questions" subtitle="Highest accuracy rates" rows={data.questionMetrics.easiest} valueLabel="accuracy" valueKey="accuracy" suffix="%" />
            <QuestionList title="Most used" subtitle="Highest attempt volume" rows={data.questionMetrics.mostUsed} valueLabel="attempts" valueKey="attempts" />
            <QuestionList title="Most flagged" subtitle="Reported for review" rows={data.questionMetrics.mostFlagged} valueLabel="flags" valueKey="flagCount" />
          </div>
        </>
      )}
    </div>
  );
}

function QuestionList({
  title,
  subtitle,
  rows,
  valueLabel,
  valueKey,
  suffix = '',
}: {
  title: string;
  subtitle: string;
  rows: QuestionRow[];
  valueLabel: string;
  valueKey: 'accuracy' | 'attempts' | 'flagCount';
  suffix?: string;
}) {
  return (
    <section className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-6">
      <div className="mb-4">
        <h3 className="font-display text-[15px] font-bold text-slate-900">{title}</h3>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </div>
      {rows.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-sm text-slate-500">
          No data recorded yet.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 text-sm">
          {rows.slice(0, 10).map((r) => (
            <li key={r._id} className="flex items-start justify-between gap-4 py-2.5">
              <div className="min-w-0">
                <Link
                  to={`/admin/questions/${r._id}`}
                  className="block truncate font-medium text-slate-800 transition-colors hover:text-primary-700"
                >
                  {r.preview}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500">
                  {r.subjectArea}
                  <span className="mx-1.5 text-slate-300" aria-hidden>
                    ·
                  </span>
                  {DIFFICULTY_LABELS[r.difficulty as Difficulty] ?? r.difficulty}
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap pt-0.5 text-right text-xs tabular-nums">
                <span className={`font-semibold ${valueKey === 'flagCount' && r.flagCount > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                  {r[valueKey]}
                  {suffix}
                </span>{' '}
                <span className="text-slate-400">{valueLabel}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
