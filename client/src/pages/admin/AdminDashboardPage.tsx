import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '@/components/admin/StatCard';
import AdminNavIcon from '@/components/admin/AdminNavIcon';
import { adminApi } from '@/lib/adminApi';
import type { ActivityLogEntry, AdminDashboardSummary } from '@simtest/shared';

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [activity, setActivity] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const [s, a] = await Promise.all([adminApi.dashboardSummary(), adminApi.dashboardActivity(50)]);
      setSummary(s);
      setActivity(a);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      setErr(msg ?? 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading dashboard">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton h-6 w-48" />
            <div className="skeleton h-4 w-72" />
          </div>
          <div className="flex gap-2">
            <div className="skeleton h-9 w-28 rounded-lg" />
            <div className="skeleton h-9 w-32 rounded-lg" />
          </div>
        </div>
        {[0, 1, 2].map((g) => (
          <div key={g} className="space-y-3">
            <div className="skeleton h-4 w-32" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-slate-200/90 bg-white p-5">
                  <div className="skeleton h-4 w-24" />
                  <div className="skeleton mt-4 h-7 w-20" />
                  <div className="skeleton mt-3 h-3 w-28" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (err || !summary) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-6">
        <h2 className="text-sm font-semibold text-rose-900">Unable to load dashboard</h2>
        <p className="mt-1 text-sm text-rose-700">{err ?? 'Dashboard data is currently unavailable.'}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-50"
        >
          Try again
        </button>
      </div>
    );
  }

  const subjectEntries = Object.entries(summary.questions.bySubject ?? {}).sort(
    (a, b) => (b[1] as number) - (a[1] as number)
  );
  const maxSubject = Math.max(...subjectEntries.map(([, v]) => v as number), 1);
  const totalSubjectQuestions = subjectEntries.reduce((sum, [, v]) => sum + (v as number), 0);

  return (
    <div className="space-y-8">
      {/* Intro & Quick Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">Platform overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            Track user growth, question bank health, and recent exam activity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/analytics"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <AdminNavIcon name="chart" className="h-3.5 w-3.5 text-slate-500" />
            View analytics
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <AdminNavIcon name="users" className="h-3.5 w-3.5 text-slate-500" />
            Manage users
          </Link>
          <Link to="/admin/questions/new" className="btn-primary !px-3.5 !py-2 !text-xs">
            + New question
          </Link>
        </div>
      </div>

      {/* Band 1: Users & Growth */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-500">Users &amp; growth</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total users"
            value={summary.users.total.toLocaleString()}
            hint={`${summary.users.active.toLocaleString()} active`}
            icon={<AdminNavIcon name="users" />}
            accent="indigo"
          />
          <StatCard
            label="Verified"
            value={summary.users.verified.toLocaleString()}
            hint={`${summary.users.unverified.toLocaleString()} pending`}
            icon={<AdminNavIcon name="check" />}
            accent="emerald"
          />
          <StatCard
            label="Joined today"
            value={summary.users.newToday.toLocaleString()}
            hint={`${summary.users.newThisWeek.toLocaleString()} this week`}
            icon={<AdminNavIcon name="calendar" />}
            accent="violet"
          />
          <StatCard
            label="This month"
            value={summary.users.newThisMonth.toLocaleString()}
            hint="new sign-ups"
            icon={<AdminNavIcon name="calendar" />}
            accent="amber"
          />
        </div>
      </section>

      {/* Band 2: Question Bank */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-500">Question bank &amp; support</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Questions"
            value={summary.questions.total.toLocaleString()}
            hint={`${summary.questions.flagged.toLocaleString()} flagged`}
            icon={<AdminNavIcon name="help" />}
            accent="indigo"
          />
          <StatCard
            label="Passages"
            value={summary.platform.totalPassages.toLocaleString()}
            hint="reading passages"
            icon={<AdminNavIcon name="book" />}
            accent="violet"
          />
          <StatCard
            label="Recently added"
            value={summary.questions.recentlyAdded.toLocaleString()}
            hint="last 7 days"
            icon={<AdminNavIcon name="doc" />}
            accent="emerald"
          />
          <StatCard
            label="Open inquiries"
            value={summary.platform.openContactMessages.toLocaleString()}
            hint="contact messages"
            icon={<AdminNavIcon name="mail" />}
            accent="rose"
          />
        </div>
      </section>

      {/* Band 3: Exam Performance */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-500">Exam performance</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total sessions"
            value={summary.exams.totalSessions.toLocaleString()}
            hint={`${summary.exams.activeRightNow.toLocaleString()} in progress`}
            icon={<AdminNavIcon name="layers" />}
            accent="indigo"
          />
          <StatCard
            label="Completed today"
            value={summary.exams.completedToday.toLocaleString()}
            hint={`${summary.exams.completedThisWeek.toLocaleString()} this week`}
            icon={<AdminNavIcon name="clock" />}
            accent="violet"
          />
          <StatCard
            label="Average score"
            value={`${summary.exams.averageScore.toFixed(1)}%`}
            hint="across completed exams"
            icon={<AdminNavIcon name="target" />}
            accent="emerald"
          />
          <StatCard
            label="Completion rate"
            value={`${summary.exams.averageCompletionRate.toFixed(1)}%`}
            hint="finished vs started"
            icon={<AdminNavIcon name="check" />}
            accent="amber"
          />
        </div>
      </section>

      {/* Balanced Lower Split: Breakdown + Activity */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
        <section className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-6">
          <div className="mb-5 flex items-baseline justify-between gap-3">
            <div>
              <h3 className="font-display text-[15px] font-bold text-slate-900">Questions by subject</h3>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {totalSubjectQuestions.toLocaleString()} categorized items
              </p>
            </div>
            <Link to="/admin/questions" className="whitespace-nowrap text-xs font-semibold text-primary-700 hover:underline">
              Browse bank →
            </Link>
          </div>
          {subjectEntries.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-sm text-slate-500">
              No subject breakdown available yet.
            </div>
          ) : (
            <ul className="space-y-4">
              {subjectEntries.map(([k, v]) => {
                const count = v as number;
                const share = totalSubjectQuestions > 0 ? Math.round((count / totalSubjectQuestions) * 100) : 0;
                return (
                  <BarRow key={k} label={formatSubject(k)} value={count} share={share} max={maxSubject} />
                );
              })}
            </ul>
          )}
        </section>

        <section className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-6">
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <div>
              <h3 className="font-display text-[15px] font-bold text-slate-900">Recent activity</h3>
              <p className="mt-0.5 text-xs text-slate-500">Latest administrative and system actions</p>
            </div>
            <Link to="/admin/audit-log" className="whitespace-nowrap text-xs font-semibold text-primary-700 hover:underline">
              View full log →
            </Link>
          </div>
          {activity.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-sm text-slate-500">
              No activity recorded yet.
            </div>
          ) : (
            <ul className="-mx-2 max-h-[360px] divide-y divide-slate-100 overflow-y-auto px-2">
              {activity.slice(0, 20).map((a) => {
                const actorName = (a as ActivityLogEntry & { actorName?: string }).actorName ?? 'System';
                return (
                  <li key={a._id} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{a.action}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {actorName}
                        <span className="mx-1.5 text-slate-300" aria-hidden>
                          ·
                        </span>
                        {a.targetType ?? 'platform'}
                      </p>
                    </div>
                    <time className="shrink-0 pt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      {formatShortTime(a.createdAt)}
                    </time>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function BarRow({ label, value, share, max }: { label: string; value: number; share: number; max: number }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="truncate font-medium text-slate-700">{label}</span>
        <span className="shrink-0 tabular-nums">
          <span className="font-semibold text-slate-900">{value.toLocaleString()}</span>
          <span className="ml-1.5 text-slate-400">{share}%</span>
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-primary-600 transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </li>
  );
}

function formatSubject(raw: string) {
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatShortTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  return isToday
    ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
