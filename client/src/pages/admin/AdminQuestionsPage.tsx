import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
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

// Groups likely duplicates: same subject -> subtopic -> difficulty become adjacent.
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

  const refresh = async () => {
    const requestId = ++latestRefreshRequestId.current;
    setLoading(true);
    try {
      const scope: Record<string, string | boolean | undefined> = selectedSetId === '__unassigned__' ? { unassigned: true } : selectedSetId ? { setId: selectedSetId } : {};
      const result = await adminApi.listQuestions({
        page,
        limit: 20,
        ...scope,
        search: search.trim() || undefined,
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
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, selectedSetId, subjectArea, difficulty, questionType, hasFlaggedReports, includeDeleted, publicationStatus, sortKey]);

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
      addToast(skipped ? 'info' : 'success', `Assign ${res.added} question(s)${skipped ? `, ${skipped} skipped (must be published & unassigned).` : '.'}`);
      setSelected(new Set());
      setBulkSetId('');
      refresh();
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
        <div className="min-w-0">
          <Link to={ `/admin/questions/${r._id}`} className="line-clamp-2 font-medium text-slate-800 hover:text-primary-700">
            {r.questionTextPreview}
          </Link>
        </div>
      ),
    },
    {
      key: 'subjectArea',
      header: 'Subject',
      sortable: true,
      render: (r) => <span className="text-xs">{r.subjectArea}</span>,
    },
    {
      key: 'subtopic',
      header: 'Subtopic',
      sortable: true,
      render: (r) => <span className="text-xs">{r.subtopic}</span>,
    },
    {
      key: 'type',
      header: 'Type',
      render: (r) => (
        <span className="whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{QUESTION_TYPE_LABELS[r.type] ?? r.type}</span>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      sortable: true,
      render: (r) => <Badge variant={r.difficulty === 'easy' ? 'success' : r.difficulty === 'very_hard' ? 'danger' : 'warning'}>{DIFFICULTY_LABELS[r.difficulty]}</Badge>,
    },
    {
      key: 'correctAnswer',
      header: 'Ans',
      render: (r) => <span className="font-mono text-xs">{r.type === 'multiple_choice' || r.type === 'passage_based' ? (r.correctAnswer ?? '-') : '-'}</span>,
    },
    {
      key: 'usageCount',
      header: 'Uses',
      sortable: true,
      render: (r) => <span className="text-xs">{r.usageCount}</span>,
    },
    {
      key: 'flagCount',
      header: 'Flags',
      sortable: true,
      render: (r) => (r.flagCount > 0 ? <Badge variant="danger">{r.flagCount}</Badge> : <span className="text-xs text-slate-400">0</span>),
    },
    {
      key: 'isDeleted',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-col gap-1">
          {r.isDeleted ? <Badge variant="neutral">Deleted</Badge> : <Badge variant="success">Active</Badge>}
          <Badge variant={r.publicationStatus === 'published' ? 'success' : r.publicationStatus === 'in_review' ? 'warning' : 'neutral'}>{r.publicationStatus ?? 'draft'}</Badge>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (r) => (
        <div className="flex justify-end gap-1">
          <Link to={`/admin/questions/${r._id}`} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">
            Edit
          </Link>
          {!r.isDeleted && (
            <button type="button" onClick={() => setConfirmRow(r._id)} className="rounded-md border border-primary-200 px-2 py-1 text-xs text-primary-600 hover:bg-primary-50">
              Delete
            </button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      {/* Set selector row */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={selectedSetId}
          onChange={(e) => {
            setSelectedSetId(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        >
          <option value="">All questions</option>
          <option value="__unassigned__">Unassigned (pool)</option>
          {setOptions.map((set) => (
            <option key={set._id} value={set._id}>
              {set.name}
            </option>
          ))}
        </select>
        <Link to="/admin/question-sets" className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          Manage Sets
        </Link>
      </div>
      {/* Filters + action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (setPage(1), refresh())}
            placeholder="Search question text..."
            aria-label="Search question text"
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none"
          />
          <select
            aria-label="Filter by subject"
            value={subjectArea}
            onChange={(e) => {
              setSubjectArea(e.target.value as SubjectArea | '');
              setPage(1);
            }}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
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
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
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
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          >
            <option value="">All types</option>
            {QUESTION_TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <label className="inline-flex items-center gap-1 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={hasFlaggedReports}
              onChange={(e) => {
                setHasFlaggedReports(e.target.checked);
                setPage(1);
              }}
            />{' '}
            Flagged only
          </label>
          <label className="inline-flex items-center gap-1 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => {
                setIncludeDeleted(e.target.checked);
                setPage(1);
              }}
            />{' '}
            Include deleted
          </label>
          <select
            aria-label="Filter by publication status"
            value={publicationStatus}
            onChange={(e) => {
              setPublicationStatus(e.target.value as QuestionPublicationStatus | '');
              setPage(1);
            }}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
          >
            <option value="">Any publish status</option>
            <option value="draft">Draft</option>
            <option value="in_review">In Review</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/questions/workflow" className=" rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Workflow
          </Link>
          <Link to="/admin/questions/import-export" className=" rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Import / Export
          </Link>
          <Link to="/admin/questions/media" className=" rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Media Library
          </Link>
          {selected.size > 0 && (
            <>
              <select
                value={bulkSetId}
                onChange={(e) => setBulkSetId(e.target.value)}
                aria-label="Assign selected questions to set"
                className="rounded-md border border-slate-300 px-2 py-1.5 text-xs"
              >
                <option value="">Assign to set...</option>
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
                className="rounded-md border border-emerald-300 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
              >
                Assign {selected.size}
              </button>
              <button
                type="button"
                onClick={() => setConfirmBulk(true)}
                className="rounded-md border border-primary-300 px-3 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50"
              >
                Delete {selected.size}
              </button>
            </>
          )}
          <Link to="/admin/questions/new" className=" rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700">
            + New Question
          </Link>
        </div>
      </div>
      <p className="mb-2 text-xs text-slate-400">Tip: click a header to sort; hold Shift and click to sort by multiple columns.</p>
      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        getRowId={(r) => r._id}
        isLoading={loading}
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
        message={
          `This will soft-delete ${selected.size} question(s). They can be restored from MongoDB.`}
        confirmText="DELETE"
        confirmLabel="Delete"
        variant="danger"
        onClose={() => setConfirmBulk(false)}
        onConfirm={async () => {
          await adminApi.bulkDeleteQuestions([...selected]);
          addToast('success', 'Question deleted.');
          setSelected(new Set());
          setConfirmBulk(false);
          refresh();
        }}
      />
      <ConfirmDialog
        isOpen={confirmRow !== null}
        title="Delete question?"
        message="This question will be soft-deleted."
        confirmLabel="Delete"
        variant="danger"
        onClose={() => setConfirmRow(null)}
        onConfirm={async () => {
          if (!confirmRow) return;
          await adminApi.deleteQuestion(confirmRow);
          addToast('success', 'Deleted.');
          setConfirmRow(null);
          refresh();
        }}
      />
    </div>
  );
}
