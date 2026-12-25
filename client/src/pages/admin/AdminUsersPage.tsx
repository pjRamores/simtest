import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import DataTable, { type DataTableColumn, Pagination } from '@/components/admin/DataTable';
import Badge from '@/components/admin/Badge';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { usePersistedState } from '@/hooks/usePersistedState';
import type { AdminUserListEntry } from '@simtest/shared';

export default function AdminUsersPage() {
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const [page, setPage] = useState(1);
  const [search, setSearch] = usePersistedState('users.search', '');
  const [role, setRole] = usePersistedState<'' | 'admin' | 'reviewee'>('users.role', '');
  const [isActive, setIsActive] = usePersistedState<'' | 'true' | 'false'>('users.active', '');
  const [data, setData] = useState<{ items: AdminUserListEntry[]; total: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const hasFilters = Boolean(search.trim() || role || isActive);

  const refresh = async (override?: { search?: string; role?: '' | 'admin' | 'reviewee'; isActive?: '' | 'true' | 'false'; page?: number }) => {
    setLoading(true);
    try {
      const targetSearch = override?.search !== undefined ? override.search : search;
      const targetRole = override?.role !== undefined ? override.role : role;
      const targetActive = override?.isActive !== undefined ? override.isActive : isActive;
      const targetPage = override?.page !== undefined ? override.page : page;
      const result = await adminApi.listUsers({
        page: targetPage,
        limit: 20,
        search: targetSearch.trim() || undefined,
        role: targetRole || undefined,
        isActive: targetActive || undefined,
      });
      setData(result);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh(); /* eslint-disable-line */
  }, [page, role, isActive]);

  const resetFilters = () => {
    setSearch('');
    setRole('');
    setIsActive('');
    setPage(1);
    void refresh({ search: '', role: '', isActive: '', page: 1 });
  };

  const columns: DataTableColumn<AdminUserListEntry>[] = [
    {
      key: 'name',
      header: 'User',
      render: (r) => (
        <div className="min-w-0">
          <Link to={`/admin/users/${r._id}`} className="font-semibold text-slate-900 transition-colors hover:text-primary-700">
            {r.firstName} {r.lastName}
          </Link>
          <p className="truncate text-xs text-slate-500">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (r) => <Badge variant={r.role === 'admin' ? 'violet' : 'neutral'}>{r.role === 'admin' ? 'Admin' : 'Reviewee'}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={r.isActive ? 'success' : 'danger'}>{r.isActive ? 'Active' : 'Deactivated'}</Badge>
          {!r.isVerified && <Badge variant="warning">Unverified</Badge>}
        </div>
      ),
    },
    {
      key: 'examCount',
      header: 'Exams',
      className: 'text-right',
      render: (r) => <span className="font-mono text-xs text-slate-700 tabular-nums">{r.examCount}</span>,
    },
    {
      key: 'averageScore',
      header: 'Avg score',
      className: 'text-right',
      render: (r) => (
        <span className="font-mono text-xs text-slate-700 tabular-nums">
          {r.averageScore != null ? `${r.averageScore.toFixed(1)}%` : '–'}
        </span>
      ),
    },
    {
      key: 'lastLoginAt',
      header: 'Last login',
      render: (r) => (
        <span className="whitespace-nowrap font-mono text-xs text-slate-500 tabular-nums">
          {r.lastLoginAt ? new Date(r.lastLoginAt).toLocaleDateString() : 'Never'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (r) => (
        <span className="whitespace-nowrap font-mono text-xs text-slate-500 tabular-nums">
          {new Date(r.createdAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2">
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
              onKeyDown={(e) => e.key === 'Enter' && void refresh({ page: 1 })}
              placeholder="Search name or email…"
              aria-label="Search name or email"
              className="w-60 rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-500/15"
            />
          </div>
          <select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as '' | 'admin' | 'reviewee');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
          >
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="reviewee">Reviewee</option>
          </select>
          <select
            aria-label="Filter by account status"
            value={isActive}
            onChange={(e) => {
              setIsActive(e.target.value as '' | 'true' | 'false');
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 transition-colors focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/15"
          >
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Deactivated</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="whitespace-nowrap px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={adminApi.exportUsersUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            Export CSV
          </a>
          <Link to="/admin/users/new" className="btn-primary !px-3.5 !py-1.5 !text-xs">
            + New user
          </Link>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={data?.items ?? []}
        getRowId={(r) => r._id}
        isLoading={loading}
        emptyMessage={hasFilters ? 'No users match your current filters.' : 'No users found yet.'}
        onRowClick={(r) => navigate(`/admin/users/${r._id}`)}
      />
      <Pagination page={page} totalPages={data?.totalPages ?? 1} total={data?.total ?? 0} onPageChange={setPage} />
    </div>
  );
}
