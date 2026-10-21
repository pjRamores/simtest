import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';
import { usePersistedState } from '@/hooks/usePersistedState';
import { Pagination } from '@/components/admin/DataTable';
import { canTransition, normalizePublicationStatus } from '@/lib/questionWorkflow';
import type { AdminQuestionListEntry, QuestionPublicationStatus } from '@simtest/shared';
export default function AdminQuestionWorkflowPage() {
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<AdminQuestionListEntry[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = usePersistedState<'' | QuestionPublicationStatus>('qWorkflow.status', '');
  const [subjectArea, setSubjectArea] = usePersistedState<string>('qWorkflow.subject', '');
  const [transitioningId, setTransitioningId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const examSubjects = useAdminExamSubjects();
const refresh = async () => {
  setLoading(true);
  try {
    const result = await adminApi.listQuestions({
      page,
      limit: 20,
      includeDeleted: false,
      subjectArea: subjectArea || undefined,
      publicationStatus: filter || undefined,
      sortBy: 'updatedAt',
      sortOrder: 'desc',
    });
    setRows(result.items);
    setTotal(result.total);
    setTotalPages(result.totalPages);
    setSelectedIds(new Set());
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Could not load workflow queue.');
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  refresh();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [filter, subjectArea, page]);

const transition = async (row: AdminQuestionListEntry, status: QuestionPublicationStatus) => {
  const currentStatus = normalizePublicationStatus(row.publicationStatus);
  if (!canTransition(currentStatus, status)) {
    addToast('info', `Cannot transition from ${currentStatus} to ${status}.`);
    return;
  }

  setTransitioningId(row._id);
  try {
    await adminApi.transitionQuestionWorkflow(row._id, status);
    addToast('success', `Question moved to ${status}.`);
    refresh();
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Workflow transition failed.');
  } finally {
    setTransitioningId(null);
  }
};

// Opens the dedicated review page, passing the row's global position so its
// prev/next navigator can lazily page through the same filtered queue.
const openReview = (row: AdminQuestionListEntry, rowIndex: number) => {
  const globalIndex = (page - 1) * 20 + rowIndex;
  const params = new URLSearchParams({ index: String(globalIndex) });
  if (filter) params.set('status', filter);
  if (subjectArea) params.set('subject', subjectArea);
  navigate(`/admin/questions/${row._id}/review${params.toString()}`);
};

const allVisibleSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r._id));

const toggleSelectAll = () => {
  setSelectedIds((prev) => {
    if (rows.length > 0 && rows.every((r) => prev.has(r._id))) return new Set();
    return new Set(rows.map((r) => r._id));
  });
};

const toggleSelect = (id: string) => {
  setSelectedIds((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
};

const runBulk = async (target: 'published' | 'archived') => {
  const eligible = rows.filter((r) => selectedIds.has(r._id) && canTransition(normalizePublicationStatus(r.publicationStatus), target));
  if (eligible.length === 0) {
    addToast('info', `None of the selected questions can be ${target === 'published' ? 'published' : 'archived'}.`);
    return;
  }
  setBulkBusy(true);
  try {
    const results = await Promise.allSettled(eligible.map((r) => adminApi.transitionQuestionWorkflow(r._id, target)));
    const ok = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results.length - ok;
    const skipped = selectedIds.size - eligible.length;
    const verb = target === 'published' ? 'Published' : 'Archived';
    const parts = [`${verb} ${ok}`];
    if (failed) parts.push(`${failed} failed`);
    if (skipped) parts.push(`${skipped} skipped`);
    addToast(failed ? 'warning' : 'success', `${parts.join(', ')}.`);
  } finally {
    setBulkBusy(false);
    refresh();
  }
};
return (
  <div className="space-y-4">
<div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 className="text-lg font-semibold text-slate-900">Publishing Workflow</h2>
      <p className="text-sm text-slate-600">Review draft and in-review questions, then publish or archive.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <select
        value={subjectArea}
        onChange={(e) => {
          setSubjectArea(e.target.value);
          setPage(1);
        }}
        aria-label="Filter by subject"
        className=" rounded-md border border-slate-300 px-2 py-1.5 text-sm"
      >
        <option value="">All subjects</option>
        {examSubjects.map((s) => (
          <option key={s.key} value={s.key}>
            {s.label}
          </option>
        ))}
      </select>
      <select
        value={filter}
        onChange={(e) => {
          setFilter(e.target.value as '' | QuestionPublicationStatus);
          setPage(1);
        }}
        className=" rounded-md border border-slate-300 px-2 py-1.5 text-sm"
      >
        <option value="">All statuses</option>
        <option value="draft">Draft</option>
        <option value="in_review">In review</option>
        <option value="published">Published</option>
        <option value="archived">Archived</option>
      </select>
    </div>
  </div>
</div>

{selectedIds.size > 0 && (
  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
    <span className="text-sm text-slate-600">{selectedIds.size} selected</span>
    <button
      type="button"
      onClick={() => runBulk('published')}
      disabled={bulkBusy}
      className=" rounded-md border border-emerald-300 px-3 py-1.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
      {bulkBusy ? 'Working...' : 'Publish selected'}
    </button>
    <button
      type="button"
      onClick={() => runBulk('archived')}
      disabled={bulkBusy}
      className=" rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
      {bulkBusy ? 'Working...' : 'Archive selected'}
    </button>
    <button type="button" onClick={() => setSelectedIds(new Set())} disabled={bulkBusy} className="text-sm text-slate-500 hover:text-slate-700 disabled:opacity-50">
      Clear
    </button>
  </div>
)})
<div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
  <table className="min-w-full divide-y divide-slate-200 text-sm">
    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
      <tr>
        <th className="w-8 px-3 py-2">
          <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} aria-label="Select all questions" />
        </th>
        <th className="px-3 py-2">Question</th>
        <th className="px-3 py-2">Subject</th>
        <th className="px-3 py-2">Status</th>
        <th className="px-3 py-2">Version</th>
        <th className="px-3 py-2 text-right">Actions</th>
      </tr>
    </thead>
    <tbody>
      <tbody className="divide-y divide-slate-100">
        {loading && (
          <tr>
            <td className="px-3 py-4 text-slate-500" colSpan={6}>
              Loading workflow queue...
            </td>
          </tr>
        )}
      {!loading && rows.length === 0 && (
          <tr>
            <td className="px-3 py-4 text-slate-500" colSpan={6}>
              No questions match the current filter.
            </td>
          </tr>
        )}
      {!loading &&
        rows.map((row, rowIndex) => (
          <tr key={row._id}>
            {(() => (
              const currentStatus = normalizePublicationStatus(row.publicationStatus);
              const isBusy = transitioningId === row._id;
              const canMoveToPublished = canTransition(currentStatus, 'published');
              const canMoveToArchived = canTransition(currentStatus, 'archived');
              const canMoveToDraft = canTransition(currentStatus, 'draft');
              return (
              <>
                <td className="px-3 py-2">
                  <input type="checkbox" checked={selectedIds.has(row._id)} onChange={() => toggleSelect(row._id)} aria-label="Select question" />
                </td>
                <td className="px-3 py-2">
                  <Link to={`/admin/questions/${row._id}`} className="font-medium text-slate-800 hover:text-primary-700">
                    {row.questionTextPreview}
                  </Link>
                </td>
                <td className="px-3 py-2">{row.subjectArea}</td>
                <td className="px-3 py-2">{row.publicationStatus ?? 'draft'}</td>
                <td className="px-3 py-2">{row.version ?? 1}</td>
                <td className="px-3 py-2 text-right">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => transition(row, 'draft')}
                      disabled={isBusy || !canMoveToDraft}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => openReview(row, rowIndex)}
                      disabled={isBusy}
                      className="rounded-md border border-amber-300 px-2 py-1 text-xs text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                    >
                      Review
                    </button>
                    <button
                      type="button"
                      onClick={() => transition(row, 'published')}
                      disabled={isBusy || !canMoveToArchived}
                      className="rounded-md border border-emerald-300 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      onClick={() => transition(row, 'archived')}
                      disabled={isBusy || !canMoveToArchived}
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Archive
                    </button>
                  </div>
                </td>
              </>
        );
      })()}
    </tr>
  ))}
</tbody>
</table>
{!loading && total > 0 && <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />}
</div>
</div>
    );
}