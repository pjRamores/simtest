import { useEffect, useState } from 'react';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';

type PracticeSessionRow = {
  _id: string;
  mode: string;
  subjectArea: string | null;
  status: string;
  startedAt: string;
  completedAt: string | null;
  totalAnswered: number;
  totalCorrect: number;
  accuracyPct: number | null;
  durationMs: number | null;
  user: { _id: string; firstName: string; lastName: string; email: string } | null;
};
export default function AdminPracticeSessionsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [user, setUser] = useState('');
  const [userInput, setUserInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [data, setData] = useState<{
    items: PracticeSessionRow[];
    total: number;
    totalPages: number;
  } | null>(null);
  const refresh = async () => {
    setLoading(true);
    try {
      const result = await adminApi.listPracticeSessions({
        page,
        limit: 25,
        status: status || undefined,
        mode: mode || undefined,
        user: user || undefined,
      });
      setData(result as unknown as { items: PracticeSessionRow[]; total: number; totalPages: number });
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not load practice sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, mode, user]);

  const onDelete = async () => {
    if (!confirmDeleteId || deleting) return;
    setDeleting(confirmDeleteId);
    try {
      await adminApi.deletePracticeSession(confirmDeleteId);
      addToast('success', 'Practice session deleted.');
      setConfirmDeleteId(null);
      await refresh();
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Failed to delete practice session.');
    } finally {
      setDeleting(null);
    }
  };

  const columns: DataTableColumn<PracticeSessionRow>[] = [
    {
      key: 'user',
      header: 'User',
      render: (r) =>
        r.user ? (
          <div>
            <p className="font-medium">
              {r.user.firstName} {r.user.lastName}
            </p>
            <p className="truncate text-xs text-slate-500">{r.user.email}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">deleted</span>
        ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (r) => <span className="text-xs capitalize">{String(r.mode).replace(/_/g, ' ')}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <Badge variant={r.status === 'completed' ? 'success' : r.status === 'in_progress' ? 'info' : 'warning'}>{r.status}</Badge>,
    },
    {
      key: 'startedAt',
      header: 'Started',
      render: (r) => <span className="text-xs">{new Date(r.startedAt).toLocaleString()}</span>,
    },
    {
      key: 'accuracyPct',
      header: 'Accuracy',
      render: (r) => <span className="text-xs font-semibold">{r.accuracyPct != null ? `${r.accuracyPct.toFixed(1)}%` : '−'}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDeleteId(r._id);
          }}
          className="rounded-md border border-primary-300 px-2 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50"
        >
          Delete
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['', 'in_progress', 'completed', 'abandoned'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
              status === s ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {s === '' ? 'All statuses' : s.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {(['', 'mixed', 'review', 'new_only', 'subject_focus'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setPage(1);
            }}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
              mode === m ? 'border-primary-600 bg-primary-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {m === '' ? 'All modes' : m.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              setUser(userInput.trim());
              setPage(1);
            }
          }}
          placeholder="Filter by user name, email, or id"
          className="w-full max-w-md rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={() => {
            setUser(userInput.trim());
            setPage(1);
          }}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={() => {
            setUser(userInput.trim());
            setPage(1);
          }}
          className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Clear
        </button>
      </div>

      <DataTable columns={columns} rows={data?.items ?? []} getRowId={(r) => r._id} isLoading={loading} />
      <Pagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />

      <ConfirmDialog
        isOpen={!!confirmDeleteId}
        title="Delete practice session?"
        message="This permanently removes the practice session record and cannot be undone."
        confirmText="DELETE"
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        variant="danger"
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={onDelete}
      />
    </div>
  );
}
