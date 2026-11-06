import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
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
  setErrors({});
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
  setErrors({});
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
  setErrors({});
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
    addToast(shortfall ? 'info' : 'success', `Assigned ${result.assign} question(s)${shortfall ? ' — some targets could not be fully met (not enough questions).' : '.'}`);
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
