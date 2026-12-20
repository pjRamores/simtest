import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { EmailCampaign, EmailProviderId } from '@simtest/shared';
import { EMAIL_PROVIDERS } from '@simtest/shared';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import Spinner from '@/components/Spinner';
import ConfirmDialog from '@/components/ConfirmDialog';

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  scheduled: 'bg-amber-100 text-amber-800',
  queued: 'bg-sky-100 text-sky-800',
  sending: 'bg-sky-100 text-sky-800',
  sent: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-rose-100 text-rose-800',
  cancelled: 'bg-slate-100 text-slate-500',
};

function providerLabel(id: EmailProviderId): string {
  return EMAIL_PROVIDERS.find((p) => p.id === id)?.label ?? id;
}
export default function AdminEmailCampaignsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState<Array<{ id: EmailProviderId; configured: boolean }>>([]);
  const [pendingRemove, setPendingRemove] = useState<EmailCampaign | null>(null);
  const load = () => {
    setLoading(true);
    Promise.all([adminApi.listCampaigns(), adminApi.emailProviders()])
      .then(([list, prov]) => {
        setCampaigns(list);
        setProviders(prov.providers);
      })
      .catch(() => addToast('error', 'Failed to load campaigns'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async (c: EmailCampaign) => {
    try {
      await adminApi.deleteCampaign(c._id);
      addToast('success', 'Campaign deleted');
      setCampaigns((prev) => prev.filter((x) => x._id !== c._id));
    } catch {
      addToast('error', 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <ConfirmDialog
          isOpen={pendingRemove !== null}
          title={`Delete campaign "${pendingRemove?.name ?? ''}"?`}
          message="This cannot be undone."
          confirmLabel="Delete"
          variant="danger"
          onConfirm={async () => {
            const c = pendingRemove;
            setPendingRemove(null);
            if (c) await remove(c);
          }}
          onClose={() => setPendingRemove(null)}
        />
        <h1 className="text-xl font-bold text-slate-900">Email Campaigns</h1>
          <p className="text-sm text-slate-500">Compose and send marketing emails to targeted segments.</p>
        </div>
        <Link to="/admin/email-campaigns/new" className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700">
          New Campaign
        </Link>
      </div>

      {providers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {providers.map((p) => (
            <span
              key={p.id}
              className={`rounded-full px-3 py-1 text-xs font-medium ${p.configured ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}
              title={p.configured ? 'Credentials configured' : 'Not configured'}
            >
              <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${p.configured ? 'bg-emerald-500' : 'bg-slate-300'}`} aria-hidden />
              {providerLabel(p.id)}
            </span>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No campaigns yet. Create your first one.</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Provider</th>
                <th className="px-4 py-2 text-right">Recipients</th>
                <th className="px-4 py-2 text-right">Sent</th>
                <th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/admin/email-campaigns/${c._id}`} className="font-medium text-sky-700 hover:underline">
                      {c.name}
                    </Link>
                    <div className="text-xs text-slate-500">{c.subject}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={` rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[c.status] ?? 'bg-slate-100'}`}>
                      {c.status}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{providerLabel(c.provider)}</td>
                  <td className="px-4 py-3 text-right font-mono">{c.stats?.total ?? 0}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {c.stats?.sent ?? 0}
                    {c.stats?.failed ? <span className="text-rose-600">/ {c.stats.failed} failed</span> : null}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/admin/email-campaigns/${c._id}`} className="text-xs font-medium text-slate-600 hover:text-sky-700">
                      Edit
                    </Link>
                    {c.status !== 'sending' && (
                      <button type="button" onClick={() => setPendingRemove(c)} className="ml-3 text-xs font-medium text-rose-600 hover:underline">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
