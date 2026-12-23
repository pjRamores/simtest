import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  type Difficulty,
  type ItemAnalysisPeriod,
  type ItemAnalysisResponse,
  type ItemAnalysisRow,
  type ItemAnalysisWarningCode,
} from '@simtest/shared';

import { adminApi, type AdminQuestionSet } from '@/lib/adminApi';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';
import { usePersistedState } from '@/hooks/usePersistedState';
import { Pagination } from '@/components/admin/DataTable';
import Spinner from '@/components/Spinner';

const WARNING_LABELS: Record<ItemAnalysisWarningCode, string> = {
  insufficient_sample: 'Low sample',
  too_hard: 'Too hard',
  too_easy: 'Too easy',
  negative_discrimination: 'Negative discrimination',
  poor_discrimination: 'Poor discrimination',
  high_omission: 'High omission',
  ineffective_distractor: 'Ineffective distractor',
};

const WARNING_STYLES: Record<ItemAnalysisWarningCode, string> = {
  insufficient_sample: 'border-slate-200 bg-slate-100 text-slate-700',
  too_hard: 'border-rose-200 bg-rose-50 text-rose-700',
  too_easy: 'border-sky-200 bg-sky-50 text-sky-700',
  negative_discrimination: 'border-rose-300 bg-rose-100 text-rose-800',
  poor_discrimination: 'border-amber-200 bg-amber-50 text-amber-800',
  high_omission: 'border-orange-200 bg-orange-50 text-orange-800',
  ineffective_distractor: 'border-violet-200 bg-violet-50 text-violet-800',
};

export interface ItemAnalysisFilters {
  period: ItemAnalysisPeriod;
  setId: string;
  subjectArea: string;
  difficulty: Difficulty | '';
  warning: ItemAnalysisWarningCode | '';
  page: number;
}

export function buildItemAnalysisParams(filters: ItemAnalysisFilters) {
  return {
    period: filters.period,
    page: filters.page,
    limit: 25,
    setId: filters.setId || undefined,
    subjectArea: filters.subjectArea || undefined,
    difficulty: filters.difficulty || undefined,
    warning: filters.warning || undefined,
  };
}
export default function AdminItemAnalysisPage() {
    const subjects = useAdminExamSubjects();
    const [period, setPeriod] = usePersistedState<ItemAnalysisPeriod>('itemAnalysis.period', 'month');
    const [setId, setSetId] = usePersistedState('itemAnalysis.setId', '');
    const [subjectArea, setSubjectArea] = usePersistedState('itemAnalysis.subject', '');
    const [difficulty, setDifficulty] = usePersistedState<Difficulty | ''>('itemAnalysis.difficulty', '');
    const [warning, setWarning] = usePersistedState<ItemAnalysisWarningCode | ''>('itemAnalysis.warning', '');
    const [page, setPage] = usePersistedState('itemAnalysis.page', 1);
    const [data, setData] = useState<ItemAnalysisResponse | null>(null);
    const [sets, setSets] = useState<AdminQuestionSet[]>([]);
    const [expanded, setExpanded] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
useEffect(() => {
  let cancelled = false;
  void adminApi
    .getQuestionSets({ page: 1, limit: 100 })
    .then((result) => {
      if (!cancelled) setSets(result.items);
    })
    .catch(() => {
      if (!cancelled) setSets([]);
    });
  return () => {
    cancelled = true;
  };
}, []);

useEffect(() => {
  let cancelled = false;
  setLoading(true);
  setError(null);
  setExpanded(null);
  void adminApi
    .itemAnalysis(buildItemAnalysisParams({ period, setId, subjectArea, difficulty, warning, page }))
    .then((result) => {
      if (!cancelled) setData(result);
    })
    .catch((err) => {
      if (cancelled) return;
      setData(null);
      setError((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? 'Could not load item analysis.');
    })
    .finally(() => {
      if (!cancelled) setLoading(false);
    });
  return () => {
    cancelled = true;
  };
}, [period, setId, subjectArea, difficulty, warning, page]);

const updateFilter = (update: () => void) => {
  update();
  setPage(1);
};

const resetFilters = () => {
  setPeriod('month');
  setSetId('');
  setSubjectArea('');
  setDifficulty('');
  setWarning('');
  setPage(1);
};
return (
  <div className="space-y-5">
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Psychometric Item Analysis</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Version-specific evidence from completed mock exams. Warnings are advisory only and never change publication status.
          </p>
        </div>
        <button type="button" onClick={resetFilters} className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
          Reset filters
        </button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Filter label="Period" value={period} onChange={(value) => updateFilter(() => setPeriod(value as ItemAnalysisPeriod))}>
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
          <option value="year">Last year</option>
          <option value="all">All time</option>
        </Filter>
        <Filter label="Question set" value={setId} onChange={(value) => updateFilter(() => setSetId(value))}>
          <option value="">All sets</option>
          {sets.map((set) => (
            <option key={set._id} value={set._id}>
              {set.name}
            </option>
          ))}
        </Filter>
        <Filter label="Subject" value={subjectArea} onChange={(value) => updateFilter(() => setSubjectArea(value))}>
          <option value="">All subjects</option>
          {subjects.map((subject) => (
            <option key={subject.key} value={subject.key}>
              {subject.label}
            </option>
          ))}
        </Filter>
        <Filter label="Difficulty" value={difficulty} onChange={(value) => updateFilter(() => setDifficulty(value as Difficulty))}>
          <option value="">All difficulties</option>
          {DIFFICULTIES.map((value) => (
            <option key={value} value={value}>
              {DIFFICULTY_LABELS[value]}
            </option>
          ))}
        </Filter>
        <Filter label="Warning" value={warning} onChange={(value) => updateFilter(() => setWarning(value as ItemAnalysisWarningCode))}>
          <option value="">All items</option>
          {Object.entries(WARNING_LABELS).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </Filter>
      </div>
    </section>

    {error ? (
      <p className=" rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>
    ) : loading && !data ? (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    ) : data ? (
      <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Summary label="Versioned responses" value={data.summary.versionedResponses} hint="Total responses across all versions" />
        </div>
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="relative overflow-x-auto">
            <table className="min-w-[1050px] w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Question</th>
                  <th className="px-3 py-3 text-right">N</th>
                  <th className="px-3 py-3 text-right">Facility</th>
                  <th className="px-3 py-3 text-right">Discrimination</th>
                  <th className="px-3 py-3 text-right">Omission</th>
                  <th className="px-3 py-3 text-right">Median time</th>
                  <th className="px-4 py-3">Warnings</th>
                  <th className="w-16 py-3 py-3">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => {
                    const rowKey = `${item.questionId}:${item.questionVersion}`;
                    return <ItemRow key={rowKey} item={item} expanded={expanded === rowKey} onToggle={() => setExpanded(expanded === rowKey ? null : rowKey)} />;
                })}
                {!loading && data.items.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-14 text-center text-slate-500">
                      {data.summary.versionedResponses === 0
                        ? 'No versioned responses yet. Metrics will appear after learners complete newly created exam sessions.'
                                               : 'No item versions match the selected filters.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPageChange={setPage} />
        </section>
      </>
    ) : null}
  </div>
);
}
function ItemRow({ item, expanded, onToggle }: { item: ItemAnalysisRow; expanded: boolean; onToggle: () => void }) {
    return (
        <>
            <tr className="align-top">
                <td className="max-w-md px-4 py-3">
                    <Link to={`/admin/questions/${item.questionId}`} className="font-medium text-slate-900 hover:text-primary-700">
                        {item.preview || 'Untitled question'}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">
                        {item.subjectArea} · {item.subtopic || 'No subtopic'} · v{item.questionVersion}
                        {!item.isCurrentVersion && ` (current v${item.currentVersion})`}
                    </p>
                </td>
                <Metric value={item.exposures} />
                <Metric value={formatPercent(item.facility)} />
                <Metric value={item.discrimination === null ? '-' : item.discrimination.toFixed(2)} />
                <Metric value={formatPercent(item.omissionRate)} />
                <Metric value={item.medianResponseTimeSec === null ? '-' : `${item.medianResponseTimeSec.toFixed(1)}s`} />
                <td className="px-4 py-3">
                    <div className="flex max-w-sm flex-wrap gap-1">
                        {item.warnings.map((warning) => (
                            <span key={warning.code} className={`rounded border px-2 py-0.5 text-[11px] font-medium ${WARNING_STYLES[warning.code]}`}>
                                {WARNING_LABELS[warning.code]}
                            </span>
                        ))}
                        {item.warnings.length === 0 && <span className="text-xs text-emerald-700">No warnings</span>}
                    </div>
                </td>
                <td className="px-3 py-3 text-right">
                    <button type="button" onClick={onToggle} aria-expanded={expanded} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" title="Toggle item details">
                        {expanded ? '▲' : '▼'}
                    </button>
                </td>
            </tr>
            {expanded && (
                <tr className="bg-slate-50/70">
                    <td colSpan={8} className="px-5 py-4">
                        <div className="grid gap-5 lg:grid-cols-2">
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Distractor distribution</h3>
                                {item.distractors.length === 0 ? (
                                    <p className="mt-2 text-sm text-slate-500">Distractor analysis is available for single-response questions only.</p>
                                ) : (
                                    <div className="mt-2 space-y-2">
                                        {item.distractors.map((option) => (
                                            <div key={option.text} className="grid grid-cols-[minmax(0,1fr)_6rem] items-center gap-3 text-sm">
                                                <span className={option.isCorrect ? 'font-medium text-emerald-700' : 'text-slate-700'}>
                                                    {option.text} {option.isCorrect && '(keyed)'}
                                                </span>
                                                <span className="text-right tabular-nums text-slate-600">
                                                    {option.selections} · {formatPercent(option.selectionRate)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div>
                                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">Interpretation</h3>
                                <div className="mt-2 space-y-2 text-sm text-slate-600">
                                    {item.warnings.map((warning) => (
                                        <p key={warning.code}>{warning.message}</p>
                                    ))}
                                    {item.discrimination === null && <p>Discrimination is unavailable because the item or rest-of-exam scores lack usable variance.</p>}
                                    <p>Facility includes omissions as incorrect. Discrimination uses the item score against the rest-of-exam proportion.</p>
                                </div>
                            </div>
                        </div>
                    </td>
                </tr>
            )}
        </>
    );
}

function Filter({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
    return (
        <label className="text-xs font-medium text-slate-600">
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
            >
                {children}
            </select>
        </label>
    );
}

function Summary({ label, value, hint }: { label: string; value: number; hint?: string }) {
    return (
        <div className=" rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value.toLocaleString()}</p>
            {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
    );
}

function Metric({ value }: { value: string | number }) {
    return <td className="px-3 py-3 text-right font-medium tabular-nums text-slate-700">{value}</td>;
}

function formatPercent(value: number | null): string {
    if (value === null) return '-';
    return `${(value * 100).toFixed(1)}%`;
}
