import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import ConfirmDialog from '@/components/ConfirmDialog';
import Modal from '@/components/Modal';
import { adminApi, type AdminQuestionSet, type SetSubjectAvailability } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';

const DIFFICULTY_META = [
  { key: 'easy', label: 'Easy', color: 'text-emerald-700' },
  { key: 'medium', label: 'Medium', color: 'text-blue-700' },
  { key: 'hard', label: 'Hard', color: 'text-amber-700' },
  { key: 'very_hard', label: 'Very Hard', color: 'text-rose-700' },
] as const;

type DifficultyKey = (typeof DIFFICULTY_META)[number]['key'];
const DIFFICULTY_KEYS = DIFFICULTY_META.map((d) => d.key) as DifficultyKey[];

function zeroTargets(): Record<DifficultyKey, number> {
  return { easy: 0, medium: 0, hard: 0, very_hard: 0 };
}

interface SubjectFormEntry {
  timeLimit: number;
  targets: Record<DifficultyKey, number>;
}

function buildDefaultDistribution(subjectKeys: readonly string[]): Record<string, SubjectFormEntry> {
  return Object.fromEntries(subjectKeys.map((s) => [s, { timeLimit: 10, targets: zeroTargets() }]));
}

type FormMode = 'create' | 'edit';

interface SetForm {
  name: string;
  description: string;
  isActive: boolean;
  priority: number;
  distribution: Record<string, SubjectFormEntry>;
}

function emptyForm(subjectKeys: readonly string[]): SetForm {
  return {
    name: '',
    description: '',
    isActive: true,
    priority: 1,
    distribution: buildDefaultDistribution(subjectKeys),
  };
}

function formFromSet(set: AdminQuestionSet, subjectKeys: readonly string[]): SetForm {
  const distribution: Record<string, SubjectFormEntry> = {};
  for (const s of subjectKeys) {
    const existing = set.distribution?.[s];
    distribution[s] = {
      timeLimit: Number(existing?.timeLimit ?? 0),
      targets: {
        easy: Number(existing?.targets?.easy ?? 0),
        medium: Number(existing?.targets?.medium ?? 0),
        hard: Number(existing?.targets?.hard ?? 0),
        very_hard: Number(existing?.targets?.very_hard ?? 0),
      },
    };
  }
  return {
    name: set.name,
    description: set.description ?? '',
    isActive: set.isActive !== false,
    priority: Math.min(100, Math.max(1, Number(set.priority ?? 1))),
    distribution,
  };
}
export default function AdminQuestionSetsPage() {
    const addToast = useToastStore((s) => s.addToast);
    const examSubjects = useAdminExamSubjects();
    const subjectKeys = examSubjects.map((s) => s.key);
const [page, setPage] = useState(1);
const [data, setData] = useState<{ items: AdminQuestionSet[]; total: number; totalPages: number } | null>(null);
const [loading, setLoading] = useState(true);
const [sortBy, setSortBy] = useState('createdAt');
const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

// Modal state
const [mode, setMode] = useState<FormMode>('create');
const [showModal, setShowModal] = useState(false);
const [editTarget, setEditTarget] = useState<AdminQuestionSet | null>(null);
const [form, setForm] = useState<SetForm>(() => emptyForm(subjectKeys));
const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
const [saving, setSaving] = useState(false);
const [availability, setAvailability] = useState<Record<string, SetSubjectAvailability>>({});
const [autoFilling, setAutoFilling] = useState(false);

// Delete confirm
const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
const [deleting, setDeleting] = useState(false);

const load = async (p = page) => {
  setLoading(true);
  try {
    const result = await adminApi.getQuestionSets({ page: p, limit: 20, sort: sortBy, order: sortOrder });
    const items = result.items as AdminQuestionSet[];
    setData({ items, total: result.total, totalPages: result.totalPages });
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Could not load question sets.');
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  load(page);
}, [page, sortBy, sortOrder]);

const onSort = (key: string) => {
  if (sortBy === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
  else {
    setSortBy(key);
    setSortOrder('desc');
  }
};

const loadAvailability = async (setId?: string) => {
  try {
    const res = await adminApi.getSetAvailability(setId);
    setAvailability(res.availability ?? {});
  } catch {
    setAvailability({});
  }
};

const openCreate = () => {
  setMode('create');
  setForm(emptyForm(subjectKeys));
  setEditTarget(null);
  setShowModal(true);
  void loadAvailability(undefined);
};

const openEdit = async (set: AdminQuestionSet) => {
  setMode('edit');
  let source = set;
  if (set._id) {
    try {
      source = await adminApi.getQuestionSet(set._id);
    } catch {
      // Fall back to table row data when detail fetch fails.
    }
  }
  setForm(formFromSet(source, subjectKeys));
  setEditTarget(source);
  setShowModal(true);
  void loadAvailability(source._id);
};

const openClone = async (set: AdminQuestionSet) => {
  setMode('create');
  let source = set;
  if (set._id) {
    try {
      source = await adminApi.getQuestionSet(set._id);
    } catch {
      // Fall back to table row data when detail fetch fails.
    }
  }
  // Copy config (targets/time/priority) only; questions belong to one set.
  setForm({ ...formFromSet(source, subjectKeys), name: `Copy of ${source.name}` });
  setEditTarget(null);
  setShowModal(true);
  void loadAvailability(undefined);
};

const validate = (): boolean => {
  const next: Partial<Record<string, string>> = {};
  if (!form.name.trim()) next.name = 'Name is required.';
  const tTotal = subjectKeys.reduce((sum, s) => sum + (form.distribution[s]?.timeLimit ?? 0), 0);
  if (tTotal <= 0) next.distributionTime = 'At least one subject must have a time limit > 0.';
  setErrors(next);
  return Object.keys(next).length === 0;
};

const handleSave = async () => {
  if (!validate()) return;
  setSaving(true);
  try {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      isActive: form.isActive,
      priority: form.priority,
      distribution: form.distribution,
    };
    if (mode === 'create') {
      const created = await adminApi.createQuestionSet(payload);
      addToast('success', 'Question set created. Auto-fill or add questions below.');
      setPage(1);
      load(1);
      if (created?._id) {
        setMode('edit');
        setEditTarget(created);
        setForm(formFromSet(created, subjectKeys));
        await loadAvailability(created._id);
      } else {
        setShowModal(false);
      }
    } else if (editTarget?._id) {
      const updated = await adminApi.updateQuestionSet(editTarget._id, payload);
      addToast('success', 'Question set updated.');
      // Keep the modal open; refresh derived counts/availability in place.
      setEditTarget(updated);
      setForm(formFromSet(updated, subjectKeys));
      await loadAvailability(editTarget._id);
      load(page);
    }
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Could not save question set.');
  } finally {
    setSaving(false);
  }
};

const handleAutoFill = async () => {
  if (!editTarget?._id) return;
  setAutoFilling(true);
  try {
    const result = await adminApi.autoFillSet(editTarget._id);
    const shortfall = Object.values(result.bySubject).some((s) => Object.values(s.shortfall).some((n) => n > 0));
    addToast(shortfall ? 'info' : 'success', `Assigned ${result.assigned} question(s)${shortfall ? ' — some targets could not be fully met (not enough questions).' : '.'}`);
    const fresh = await adminApi.getQuestionSet(editTarget._id);
    setEditTarget(fresh);
    setForm(formFromSet(fresh, subjectKeys));
    await loadAvailability(editTarget._id);
    load(page);
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Auto-fill failed.');
  } finally {
    setAutoFilling(false);
  }
};

const handleToggleActive = async (set: AdminQuestionSet) => {
  if (!set._id) return;
  try {
    await adminApi.updateQuestionSet(set._id, { isActive: !set.isActive });
    addToast('success', `Set ${set.isActive ? 'deactivated' : 'activated'}.`);
    load(page);
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Could not update set.');
  }
};

const handleDelete = async () => {
  if (!confirmDeleteId) return;
  setDeleting(true);
  try {
    await adminApi.deleteQuestionSet(confirmDeleteId);
    addToast('success', 'Question set deleted.');
    setConfirmDeleteId(null);
    load(page);
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Could not delete question set.');
  } finally {
    setDeleting(false);
  }
};

const setTimeLimit = (subject: string, value: number) => {
  setForm((prev) => ({
    ...prev,
    distribution: {
      ...prev.distribution,
      [subject]: {
        ...(prev.distribution[subject] ?? { timeLimit: 0, targets: zeroTargets() }),
        timeLimit: Math.max(0, value),
      },
    },
  }));
};

const setTarget = (subject: string, difficulty: DifficultyKey, value: number) => {
  setForm((prev) => {
    const entry = prev.distribution[subject] ?? { timeLimit: 0, targets: zeroTargets() };
    return {
      ...prev,
      distribution: {
        ...prev.distribution,
        [subject]: {
          ...entry,
          targets: { ...entry.targets, [difficulty]: Math.max(0, value) },
        },
      },
    };
  });
};

const availableFor = (subject: string, difficulty: DifficultyKey): number => Number(availability[subject]?.unassigned[difficulty] ?? 0);

const assignedFor = (subject: string, difficulty: DifficultyKey): number => Number(editTarget?.distribution?.[subject]?.assigned?.[difficulty] ?? 0);

const totalTargets = subjectKeys.reduce((sum, subject) => sum + DIFFICULTY_KEYS.reduce((s, d) => s + (form.distribution[subject]?.targets[d] ?? 0), 0), 0);
const totalAssigned = subjectKeys.reduce((sum, subject) => sum + Number(editTarget?.distribution?.[subject]?.questions ?? 0), 0);
const totalTimeLimit = subjectKeys.reduce((sum, subject) => sum + (form.distribution[subject]?.timeLimit ?? 0), 0);

const subjectTargetTotal = (subject: string): number => DIFFICULTY_KEYS.reduce((sum, d) => sum + (form.distribution[subject]?.targets[d] ?? 0), 0);

const subjectPercent = (subject: string): number => (totalTargets > 0 ? Math.round((subjectTargetTotal(subject) / totalTargets) * 100) : 0);

const columns: DataTableColumn<AdminQuestionSet>[] = [
  {
    key: 'name',
    header: 'Name',
    sortable: true,
    render: (r) => (
      <div>
        <p className="font-medium text-slate-800">{r.name}</p>
        {r.description && <p className="text-xs text-slate-500 line-clamp-1">{r.description}</p>}
      </div>
    ),
  },
  {
    key: 'totalQuestions',
    header: 'Questions',
    sortable: true,
    render: (r) => (
      <div className="text-xs">
        <p>
          <span className="font-semibold">{r.totalQuestions}</span> configured
        </p>
        {typeof r.questionCount === 'number' && <p className="text-slate-500">{r.questionCount} in bank</p>}
      </div>
    ),
  },
  {
    key: 'totalTimeLimit',
    header: 'Time (min)',
    sortable: true,
    render: (r) => <span className="text-xs">{r.totalTimeLimit}</span>,
  },
  {
    key: 'usageCount',
    header: 'Exams Used',
    sortable: true,
    render: (r) => <span className="text-xs">{r.usageCount ?? 0}</span>,
  },
  {
    key: 'priority',
    header: 'Priority',
    sortable: true,
    render: (r) => <span className="text-xs">{r.priority ?? 1}</span>,
  },
  {
    key: 'isActive',
    header: 'Status',
    render: (r) => <Badge variant={r.isActive !== false ? 'success' : 'neutral'}>{r.isActive !== false ? 'Active' : 'Inactive'}</Badge>,
  },
  {
    key: 'actions',
    header: '',
    className: 'text-right',
    render: (r) => (
      <div className="flex justify-end gap-1">
        <Link to={`/admin/question-sets/${encodeURIComponent(String(r._id ?? ''))}/questions`} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">
          Questions
        </Link>
        <button type="button" onClick={() => openEdit(r)} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">
          Edit
        </button>
        <button type="button" onClick={() => void openClone(r)} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">
          Clone
        </button>
        <button type="button" onClick={() => handleToggleActive(r)} className="rounded-md border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50">
          {r.isActive !== false ? 'Deactivate' : 'Activate'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmDeleteId(r._id ?? null)}
          className="rounded-md border border-primary-200 px-2 py-1 text-xs text-primary-600 hover:bg-primary-50"
        >
          Delete
        </button>
      </div>
    ),
  },
];
return (
  <div className="space-y-4">
<div className="flex items-center justify-between">
  <div className="text-sm text-slate-500">
    Manage exam question sets. Set per-subject time and difficulty targets, then auto-fill or manually assign published questions. Assigned counts are derived from the question bank.
  </div>
  <div className="flex gap-2">
    <Link to="/admin/questions" className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
      ← Back to Questions
    </Link>
    <button type="button" onClick={openCreate} className="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700">
      + New Question Set
    </button>
  </div>
</div>

<DataTable columns={columns} rows={data?.items ?? []} getRowId={(r) => r._id ?? ''} isLoading={loading} onSort={onSort} sortBy={sortBy} sortOrder={sortOrder} />
<Pagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />
{/* Create / Edit Modal */}
<Modal isOpen={showModal} onClose={() => setShowModal(false)} title={mode === 'create' ? 'New Question Set' : 'Edit Question Set'}>
  <div className="space-y-4 text-sm">
    {/* Name */}
    <div>
      <label htmlFor="qs-name" className="mb-1 block text-xs font-semibold text-slate-700">Name *</label>
      <input
        id="qs-name"
        type="text"
        value={form.name}
        onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
        className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none"
      />
      {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
    </div>

    {/* Description */}
    <div>
      <label htmlFor="qs-description" className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
      <textarea
        id="qs-description"
        value={form.description}
        onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
        rows={2}
        className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none"
      />
    </div>

    {/* Active toggle */}
    <div className="flex items-center gap-2">
      <input id="set-active" type="checkbox" checked={form.isActive} onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))} />
      <label htmlFor="set-active" className="text-xs font-semibold text-slate-700">
        Active (visible for exam selection)
      </label>
    </div>

    {/* Priority */}
    <div>
      <label htmlFor="qs-priority" className="mb-1 block text-xs font-semibold text-slate-700">
        Priority
        <span className="ml-1 font-normal text-slate-500">(1-100; lower value = higher priority when selecting sets for users)</span>
      </label>
      <input
        id="qs-priority"
        type="number"
        min={1}
        max={100}
        step={1}
        value={form.priority}
        onChange={(e) => {
          const val = Math.min(100, Math.max(1, Math.floor(Number(e.target.value) || 1)));
          setForm((p) => ({ ...p, priority: val }));
        }}
        className="w-24 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-primary-500 focus:outline-none"
      />
    </div>

    {/* Subject distribution + difficulty targets */}
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Subject &amp; Difficulty Targets</p>
        <p className="text-[11px] text-slate-500">Set time + per-difficulty targets, then auto-fill from the published pool.</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">Total Time</p>
          <p className="mt-1 text-lg font-semibold text-slate-800">{totalTimeLimit} min</p>
        </div>
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">Target Items</p>
          <p className="mt-1 text-lg font-semibold text-slate-800">{totalTargets}</p>
        </div>
        <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">Assigned</p>
          <p className="mt-1 text-lg font-semibold text-slate-800">{totalAssigned}</p>
        </div>
      </div>
      {mode === 'edit' && editTarget?._id ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary-200 bg-primary-50 px-3 py-2">
          <p className="text-[11px] text-primary-800">Auto-fill assigns published, unassigned questions (oldest first) to meet the targets.</p>
          <div className="flex gap-2">
            <Link
              to={`/admin/question-sets/${editTarget._id}/questions`}
              className="rounded-md border border-primary-300 bg-white px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-100"
            >
              Manage questions
            </Link>
            <button
              type="button"
              onClick={() => void handleAutoFill()}
              disabled={autoFilling}
              className="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {autoFilling ? 'Filling...' : 'Auto-fill from pool'}
            </button>
          </div>
        </div>
      ) : (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
          Save the set to enable auto-fill and manual question assignment.
        </p>
      )}

      <div className="space-y-2 rounded-lg border border-slate-200 p-2">
        {examSubjects.map((subjectItem) => {
          const subject = subjectItem.key;
          const entry = form.distribution[subject];
          return (
            <div key={subject} className="rounded-md bg-white p-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  {subjectItem.label}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{subjectPercent(subject)}%</span>
                </span>
                <label className="flex items-center gap-1 text-[11px] text-slate-500">
                  Time
                  <input
                    type="number"
                    min={0}
                    value={entry?.timeLimit ?? 0}
                    onChange={(e) => setTimeLimit(subject, Number(e.target.value))}
                    className="w-16 rounded border border-slate-300 px-2 py-1 text-center text-xs focus:border-primary-500 focus:outline-none"
                    aria-label={`${subjectItem.label} time limit in minutes`}
                  />
                  min
                </label>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DIFFICULTY_META.map((d) => {
                  const inputId = `t-${subject}-${d.key}`;
                  const hintId = `h-${subject}-${d.key}`;
                  const target = entry?.targets[d.key] ?? 0;
                  const assigned = assignedFor(subject, d.key);
                  const available = availableFor(subject, d.key);
                  // Not enough published questions exist to reach this target.
                  const shortfall = Math.max(0, target - (assigned + available));
                  const needsMore = shortfall > 0;
                  return (
                    <div key={d.key}>
                      <label htmlFor={inputId} className={`block text-[11px] font-semibold ${d.color}`}>
                        {d.label}
                      </label>
                      <input
                        id={inputId}
                        type="number"
                        min={0}
                        value={target}
                        onChange={(e) => setTarget(subject, d.key, Number(e.target.value))}
                        aria-describedby={hintId}
                        className={`mt-0.5 w-full rounded border px-2 py-1 text-center text-xs focus:outline-none ${
                          needsMore ? 'border-amber-400 bg-amber-50' : 'border-slate-300 focus:border-primary-500'
                        }`}
                      />
                      <p id={hintId} className={`mt-0.5 text-[10px] ${needsMore ? 'text-amber-600' : 'text-slate-400'}`}>
                        {needsMore ? `Publish ${shortfall} more` : `${assigned} set · ${available} avail`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {errors.distributionTime && <p className="mt-1 text-xs text-red-600">{errors.distributionTime}</p>}
    </div>

    <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
      <button
        type="button"
        onClick={() => setShowModal(false)}
        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
      >
        Close
      </button>
      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="rounded-md bg-primary-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
      >
        {saving ? 'Saving...' : mode === 'create' ? 'Create Set' : 'Save Changes'}
      </button>
    </div>
  </div>
</Modal>
<ConfirmDialog
  isOpen={Boolean(confirmDeleteId)}
  title="Delete question set?"
  message="This will soft-delete the set (mark inactive). Questions inside are not deleted."
  confirmText="DELETE"
  confirmLabel="Delete"
  variant="danger"
  onClose={() => setConfirmDeleteId(null)}
  onConfirm={handleDelete}
  isLoading={deleting}
/>
</div>
);
}
