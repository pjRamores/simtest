import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { useSetFilter } from '@/hooks/useSetFilter';

import {
  type AdminQuestionListEntry,
  DIFFICULTIES,
  type Difficulty,
  DIFFICULTY_LABELS,
  type QuestionPublicationStatus,
  QUESTION_TYPE_LABELS,
  type SubjectArea,
} from '@simtest/shared';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';
import { usePersistedState } from '@/hooks/usePersistedState';

const QUESTION_TYPE_OPTIONS = ['multiple_choice', 'multiple_response', 'ordering', 'matching', 'passage_based'] as const;

interface SortSpec {
  key: string;
  order: 'asc' | 'desc';
}

const DEFAULT_SORT: SortSpec[] = [
  { key: 'subjectArea', order: 'asc' },
  { key: 'subtopic', order: 'asc' },
  { key: 'difficulty', order: 'asc' },
];

export default function AdminQuestionsPage() {
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const { setOptions, selectedSetId, setSelectedSetId } = useSetFilter();
  const examSubjects = useAdminExamSubjects();
  const [page, setPage] = useState(1);
  const [search, setSearch] = usePersistedState('questions.search', '');
  const [subjectArea, setSubjectArea] = usePersistedState<SubjectArea | ''>('questions.subject', '');
  const [difficulty, setDifficulty] = usePersistedState<Difficulty | ''>('questions.difficulty', '');
  const [questionType, setQuestionType] = usePersistedState<string>('questions.type', '');
  const [hasFlaggedReports, setHasFlaggedReports] = usePersistedState('questions.flagged', false);
  const [includeDeleted, setIncludeDeleted] = usePersistedState('questions.includeDeleted', false);
  const [publicationStatus, setPublicationStatus] = usePersistedState<QuestionPublicationStatus | ''>('questions.status', '');
  const [sortState, setSortState] = usePersistedState<SortSpec[]>('questions.sort', DEFAULT_SORT);
  const sortKey = sortState.map((s) => `${s.key}:${s.order}`).join(',');

  const [data, setData] = useState<{
    items: AdminQuestionListEntry[];
    total: number;
    totalPages: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmBulk, setConfirmBulk] = useState(false);
  const [bulkSetId, setBulkSetId] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [confirmRow, setConfirmRow] = useState<string | null>(null);
  const latestRefreshRequestId = useRef(0);

  const hasFilters = Boolean(
    selectedSetId || search.trim() || subjectArea || difficulty || questionType || hasFlaggedReports || includeDeleted || publicationStatus
  );

  const refresh = async (override?: { search?: string; page?: number }) => {
    const requestId = ++latestRefreshRequestId.current;
    setLoading(true);
    try {
      const targetSearch = override?.search !== undefined ? override.search : search;
      const targetPage = override?.page !== undefined ? override.page : page;
      const scope: Record<string, string | boolean | undefined> =
        selectedSetId === '__unassigned__' ? { unassigned: true } : selectedSetId ? { setId: selectedSetId } : {};
      const result = await adminApi.listQuestions({
        page: targetPage,
        limit: 20,
        ...scope,
        search: targetSearch.trim() || undefined,
        subjectArea: subjectArea || undefined,
        difficulty: difficulty || undefined,
        type: questionType || undefined,
        hasFlaggedReports: hasFlaggedReports || undefined,
        includeDeleted: includeDeleted || undefined,
        publicationStatus: publicationStatus || undefined,
        sort: sortKey || undefined,
      });
      if (requestId === latestRefreshRequestId.current) {
        setData(result);
      }
    } catch (e) {
      if (requestId === latestRefreshRequestId.current) {
        const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
        addToast('error', msg ?? 'Could not load questions.');
      }
    } finally {
      if (requestId === latestRefreshRequestId.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedSetId, subjectArea, difficulty, questionType, hasFlaggedReports, includeDeleted, publicationStatus, sortKey]);

  const resetFilters = () => {
    setSelectedSetId('');
    setSearch('');
    setSubjectArea('');
    setDifficulty('');
    setQuestionType('');
    setHasFlaggedReports(false);
    setIncludeDeleted(false);
    setPublicationStatus('');
    setPage(1);
    void refresh({ search: '', page: 1 });
  };

  const onSort = (key: string, additive: boolean) => {
    const flip = (o: 'asc' | 'desc') => (o === 'asc' ? 'desc' : 'asc');
    setSortState((prev) => {
      const idx = prev.findIndex((s) => s.key === key);
      if (additive) {
        if (idx === -1) return [...prev, { key, order: 'asc' }];
        const next = [...prev];
        next[idx] = { key, order: flip(next[idx]!.order) };
        return next;
      }
      if (prev.length === 1 && prev[0]!.key === key) {
        return [{ key, order: flip(prev[0]!.order) }];
      }
      return [{ key, order: 'asc' }];
    });
    setPage(1);
  };

  const assignSelected = async () => {
    if (!bulkSetId || selected.size === 0) return;
    setAssigning(true);
    try {
      const res = await adminApi.updateSetQuestions(bulkSetId, { add: [...selected] });
      const skipped = res.skipped.length;
      addToast(
        skipped ? 'info' : 'success',
        `Assigned ${res.added} question(s)${skipped ? `, ${skipped} skipped (must be published & unassigned).` : '.'}`
      );
      setSelected(new Set());
      setBulkSetId('');
      void refresh();
    } catch {
      addToast('error', 'Could not assign questions.');
    } finally {
      setAssigning(false);
    }
  };

  const columns: DataTableColumn<AdminQuestionListEntry>[] = [
    {
      key: 'questionTextPreview',
      header: 'Question',
      render: (r) => (
        <div className="min-w-[220px] max-w-md">
          <Link
            to={`/admin/questions/${r._id}`}
            className="line-clamp-2 font-medium text-slate-800 transition-colors hover:text-primary-700"
          >
            {r.questionTextPreview}
          </Link>
        </div>
      ),
    },
    {
      key: 'subjectArea',
      header: 'Subject',
      sortable: true,
      render: (r) => (
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-800">{r.subjectArea}</p>
          {r.subtopic && <p className="truncate text-[11px] text-slate-500">{r.subtopic}</p>}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => (
        <span className="whitespace-nowrap text-xs text-slate-600">{QUESTION_TYPE_LABELS[r.type] ?? r.type}</span>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      sortable: true,
      render: (r) => (
        <Badge variant={r.difficulty === 'easy' ? 'success' : r.difficulty === 'very_hard' ? 'danger' : 'warning'}>
          {DIFFICULTY_LABELS[r.difficulty]}
        </Badge>
      ),
    },
    {
      key: 'correctAnswer',
      header: 'Ans',
      className: 'text-center',
      render: (r) => (
        <span className="font-mono text-xs font-medium text-slate-700">
          {r.type === 'multiple_choice' || r.type === 'passage_based' ? (r.correctAnswer ?? '–') : '–'}
        </span>
      ),
    },
    {
      key: 'usageCount',
      header: 'Uses',
      sortable: true,
      className: 'text-right',
      render: (r) => <span className="font-mono text-xs text-slate-700 tabular-nums">{r.usageCount}</span>,
    },
    {
      key: 'flagCount',
      header: 'Flags',
      sortable: true,
      className: 'text-right',
      render: (r) =>
        r.flagCount > 0 ? (
          <Badge variant="danger">{r.flagCount}</Badge>
        ) : (
          <span className="font-mono text-xs text-slate-400 tabular-nums">0</span>
        ),
    },
    {
      key: 'isDeleted',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1">
          {r.isDeleted && <Badge variant="neutral">Deleted</Badge>}
          <Badge
            variant={
              r.publicationStatus === 'published'
                ? 'success'
                : r.publicationStatus === 'in_review'
                  ? 'warning'
                  : 'neutral'
            }
          >
            {r.publicationStatus === 'in_review'
              ? 'In review'
              : (r.publicationStatus ?? 'draft').replace(/^./, (c) => c.toUpperCase())}
          </Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (r) => (
        <div className="flex justify-end gap-1.5 whitespace-nowrap">
          <Link
            to={`/admin/questions/${r._id}`}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Edit
          </Link>
          {!r.isDeleted && (
            <button
              type="button"
              onClick={() => setConfirmRow(r._id)}
              className="rounded-md border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
            >
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top action strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Question set scope"
            value={selectedSetId}
            onChange={(e) => {
              setSelectedSetId(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 transition-colors focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
          >
            <option value="">All questions</option>
            <option value="__unassigned__">Unassigned pool</option>
            {setOptions.map((set) => (
              <option key={set._id} value={set._id}>
                {set.name}
              </option>
            ))}
          </select>
          <Link
            to="/admin/question-sets"
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Manage sets
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/questions/workflow"
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Workflow
          </Link>
          <Link
            to="/admin/questions/import-export"
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Import / Export
          </Link>
          <Link
            to="/admin/questions/media"
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Media library
          </Link>
          <Link to="/admin/questions/new" className="btn-primary !px-3.5 !py-1.5 !text-xs">
            + New question
          </Link>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/90 bg-white p-3.5">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="m16 16 4 4" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (setPage(1), void refresh({ page: 1 }))}
            placeholder="Search question text…"
            aria-label="Search question text"
            className="w-56 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/15"
          />
        </div>
        <select
          aria-label="Filter by subject"
          value={subjectArea}
          onChange={(e) => {
            setSubjectArea(e.target.value as SubjectArea | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
        >
          <option value="">All subjects</option>
          {examSubjects.map((s) => (
            <option key={s.key} value={s.key}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value as Difficulty | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
        >
          <option value="">All difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {DIFFICULTY_LABELS[d]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by question type"
          value={questionType}
          onChange={(e) => {
            setQuestionType(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
        >
          <option value="">All types</option>
          {QUESTION_TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {QUESTION_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by publication status"
          value={publicationStatus}
          onChange={(e) => {
            setPublicationStatus(e.target.value as QuestionPublicationStatus | '');
            setPage(1);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
        >
          <option value="">Any publish status</option>
          <option value="draft">Draft</option>
          <option value="in_review">In Review</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
        <div className="flex items-center gap-3 pl-1">
          <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-slate-300 accent-primary-600"
              checked={hasFlaggedReports}
              onChange={(e) => {
                setHasFlaggedReports(e.target.checked);
                setPage(1);
              }}
            />
            Flagged
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 rounded border-slate-300 accent-primary-600"
              checked={includeDeleted}
              onChange={(e) => {
                setIncludeDeleted(e.target.checked);
                setPage(1);
              }}
            />
            Deleted
          </label>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto whitespace-nowrap px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Contextual bulk selection bar */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-200 bg-primary-50/70 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-primary-900 tabular-nums">
              {selected.size} question{selected.size === 1 ? '' : 's'} selected
            </span>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="text-xs font-medium text-primary-700 hover:underline"
            >
              Clear selection
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkSetId}
              onChange={(e) => setBulkSetId(e.target.value)}
              aria-label="Assign selected questions to set"
              className="rounded-lg border border-primary-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-primary-400 focus:outline-none"
            >
              <option value="">Assign to set…</option>
              {setOptions.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!bulkSetId || assigning}
              onClick={() => void assignSelected()}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
            >
              {assigning ? 'Assigning…' : 'Assign'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmBulk(true)}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-400">Tip: click a column header to sort, or Shift-click to layer multiple sorts.</p>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        getRowId={(r) => r._id}
        isLoading={loading}
        emptyMessage={hasFilters ? 'No questions match your current filters.' : 'No questions in this exam yet.'}
        selectable
        selectedIds={selected}
        onSelectionChange={setSelected}
        onSort={onSort}
        sortState={sortState}
        onRowClick={(r) => navigate(`/admin/questions/${r._id}`)}
      />
      <Pagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        isOpen={confirmBulk}
        title="Delete selected questions?"
        message={`This will soft-delete ${selected.size} question(s). They can be restored later from the database.`}
        confirmText="DELETE"
        confirmLabel="Delete"
        variant="danger"
        onClose={() => setConfirmBulk(false)}
        onConfirm={async () => {
          await adminApi.bulkDeleteQuestions([...selected]);
          addToast('success', 'Questions deleted.');
          setSelected(new Set());
          setConfirmBulk(false);
          void refresh();
        }}
      />
      <ConfirmDialog
        isOpen={confirmRow !== null}
        title="Delete question?"
        message="This question will be soft-deleted and hidden from new exams."
        confirmLabel="Delete"
        variant="danger"
        onClose={() => setConfirmRow(null)}
        onConfirm={async () => {
          if (!confirmRow) return;
          await adminApi.deleteQuestion(confirmRow);
          addToast('success', 'Question deleted.');
          setConfirmRow(null);
          void refresh();
        }}
      />
    </div>
  );
}
