import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { EmailCampaign, EmailProviderConfig, EmailProviderId, RecipientFilter, RecipientPreview } from '@simtest/shared';
import { EMAIL_PROVIDERS, listImplementedExams } from '@simtest/shared';
import { adminApi } from '@/lib/adminApi';
import { renderMarkdown } from '@/lib/markdown';
import { useToastStore } from '@/stores/toastStore';
import Spinner from '@/components/Spinner';
import ConfirmDialog from '@/components/ConfirmDialog';

type FormState = {
  name: string;
  subject: string;
  preheader: string;
  fromName: string;
  replyTo: string;
  provider: EmailProviderId;
  format: 'markdown' | 'html';
  body: string;
  cc: string;
  bcc: string;
  scheduledAt: string;
  filters: RecipientFilter;
};

const DEFAULT_FILTERS: RecipientFilter = {
  onlyVerified: false,
  onlyActive: true,
  role: 'all',
  subscriptionTier: 'all',
  examSlug: null,
  submittedMockExam: false,
  signedUpAfter: null,
  signedUpBefore: null,
  lastActiveAfter: null,
  lastActiveBefore: null,
};

function emptyForm(config?: EmailProviderConfig): FormState {
  return {
    name: '',
    subject: '',
    preheader: '',
    fromName: config?.fromName ?? 'SimTest',
    replyTo: '',
    provider: config?.provider ?? 'resend',
    format: 'markdown',
    body: 'Hi {{firstName}},\n\n',
    cc: '',
    bcc: '',
    scheduledAt: '',
    filters: { ...DEFAULT_FILTERS },
  };
}

function toForm(c: EmailCampaign): FormState {
  return {
    name: c.name,
    subject: c.subject,
    preheader: c.preheader ?? '',
    fromName: c.fromName,
    replyTo: c.replyTo ?? '',
    provider: c.provider,
    format: c.content.format,
    body: c.content.body,
    cc: (c.cc ?? []).join(', '),
    bcc: (c.bcc ?? []).join(', '),
    scheduledAt: c.scheduledAt ? c.scheduledAt.slice(0, 16) : '',
    filters: { ...DEFAULT_FILTERS, ...c.filters },
  };
}

function toPayload(f: FormState): Partial<EmailCampaign> {
  const emails = (s: string) =>
    s
      .split(/[;;\n]/)
      .map((e) => e.trim())
      .filter(Boolean);
  return {
    name: f.name,
    subject: f.subject,
    preheader: f.preheader || null,
    fromName: f.fromName,
    replyTo: f.replyTo || null,
    provider: f.provider,
    content: { format: f.format, body: f.body },
    cc: emails(f.cc),
    bcc: emails(f.bcc),
    scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString() : null,
    filters: f.filters,
  };
}

function Field({ label, children }: { label: string; children: React.ReactNode }): JSX.Element {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export default function AdminEmailCampaignEditPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [campaign, setCampaign] = useState<EmailCampaign | null>(null);
  const [providers, setProviders] = useState<Array<{ id: EmailProviderId; configured: boolean }>>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState<RecipientPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [pendingSend, setPendingSend] = useState(false);
  const [pendingCancelCampaign, setPendingCancelCampaign] = useState(false);
  const exams = useMemo(() => listImplementedExams(), []);

  useEffect(() => {
    adminApi
      .emailProviders()
      .then((p) => {
        setProviders(p.providers);
        if (isNew) setForm((f) => ({ ...f, fromName: f.fromName || p.config.fromName, provider: p.config.provider }));
      })
      .catch(() => undefined);

    if (!isNew && id) {
      adminApi
        .getCampaign(id)
        .then((c) => {
          setCampaign(c);
          setForm(toForm(c));
        })
        .catch(() => addToast('error', 'Failed to load campaign'))
        .finally(() => setLoading(false));
    }
  }, [id, isNew]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }));
  const patchFilter = (p: Partial<RecipientFilter>) => setForm((f) => ({ ...f, filters: { ...f.filters, ...p } }));

  const save = async () => {
    if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) {
      addToast('error', 'Name, subject, and content are required');
      return null;
    }
    setSaving(true);
    try {
      const payload = toPayload(form);
      const result = isNew ? await adminApi.createCampaign(payload) : await adminApi.updateCampaign(id!, payload);
      setCampaign(result);
      addToast('success', 'Campaign saved');
      if (isNew) navigate(`/admin/email-campaigns/${result._id}`, { replace: true });
      return result;
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Save failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const runPreview = async () => {
    setPreviewing(true);
    try {
      setPreview(await adminApi.previewRecipients(form.filters));
    } catch {
      addToast('error', 'Preview failed');
    } finally {
      setPreviewing(false);
    }
  };

  const sendTest = async () => {
    if (!testEmail.trim()) return addToast('error', 'Enter a test email address');
    const saved = campaign ?? (await save());
    if (!saved) return;
    try {
      await adminApi.testSendCampaign(saved._id, testEmail.trim());
      addToast('success', `Test sent to ${testEmail.trim()}`);
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Test send failed');
    }
  };

  const sendCampaign = async () => {
    const saved = campaign ?? (await save());
    if (!saved) return;
    try {
      const r = await adminApi.sendCampaign(saved._id);
      addToast('success', `Queued for ${r.recipients} recipient(s)`);
      navigate('/admin/email-campaigns');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Send failed');
    }
  };

  const providerConfigured = providers.find((p) => p.id === form.provider)?.configured ?? false;

  const previewHtml = useMemo(() => (form.format === 'markdown' ? renderMarkdown(form.body) : form.body), [form.format, form.body]);

  if (loading)
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  return (
    <div className="space-y-6">
      <ConfirmDialog
        isOpen={pendingSend}
        title={`Send "${campaign?.name ?? form.name}" now?`}
        message="This will email all matching recipients. This cannot be undone."
        confirmLabel="Send now"
        variant="danger"
        onConfirm={async () => {
          setPendingSend(false);
          await sendCampaign();
        }}
        onClose={() => setPendingSend(false)}
      />
      <ConfirmDialog
        isOpen={pendingCancelCampaign}
        title="Cancel this campaign?"
        message="Queued and scheduled sends will be stopped."
        confirmLabel="Cancel campaign"
        variant="danger"
        onConfirm={async () => {
          setPendingCancelCampaign(false);
          try {
            if (!campaign) return;
            await adminApi.cancelCampaign(campaign._id);
            addToast('success', 'Campaign cancelled');
            navigate('/admin/email-campaigns');
          } catch {
            addToast('error', 'Cancel failed');
          }
        }}
        onClose={() => setPendingCancelCampaign(false)}
      />
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">{isNew ? 'New Campaign' : 'Edit Campaign'}</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save draft'}
          </button>
          <button
            type="button"
            onClick={() => setPendingSend(true)}
            disabled={saving || !providerConfigured}
            className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            title={providerConfigured ? '' : 'Selected provider is not configured'}
          >
            Send now
          </button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: content */}
        <div className="space-y-4">
          <Field label="Campaign name">
            <input className="input-field" value={form.name} onChange={(e) => patch({ name: e.target.value })} />
          </Field>
          <Field label="Subject">
            <input className="input-field" value={form.subject} onChange={(e) => patch({ subject: e.target.value })} />
          </Field>
          <Field label="Preheader (inbox preview text)">
            <input className="input-field" value={form.preheader} onChange={(e) => patch({ preheader: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="From name">
              <input className="input-field" value={form.fromName} onChange={(e) => patch({ fromName: e.target.value })} />
            </Field>
            <Field label="Reply-to (optional)">
              <input className="input-field" value={form.replyTo} onChange={(e) => patch({ replyTo: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Provider">
              <select className="input-field" value={form.provider} onChange={(e) => patch({ provider: e.target.value as EmailProviderId })}>
                {EMAIL_PROVIDERS.map((p) => {
                  const configured = providers.find((x) => x.id === p.id)?.configured;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.label}
                      {configured ? '' : ' (not configured)'}
                    </option>
                  );
                })}
              </select>
            </Field>
            <Field label="Content format">
              <select className="input-field" value={form.format} onChange={(e) => patch({ format: e.target.value as 'markdown' | 'html' })}>
                <option value="markdown">Markdown</option>
                <option value="html">HTML</option>
              </select>
            </Field>
          </div>
          <Field label="Body — supports {{firstName}}, {{email}}, {{unsubscribeUrl}}">
            <textarea className="input-field font-mono text-sm" rows={12} value={form.body} onChange={(e) => patch({ body: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="CC (comma-separated)">
              <input className="input-field" value={form.cc} onChange={(e) => patch({ cc: e.target.value })} />
            </Field>
            <Field label="BCC (comma-separated)">
              <input className="input-field" value={form.bcc} onChange={(e) => patch({ bcc: e.target.value })} />
            </Field>
          </div>
        </div>
        {/* Right: preview + audience + actions */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 text-sm font-semibold text-slate-700">Preview</h2>
            <div className="prose prose-slate max-w-none rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">Recipients</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Checkbox label="Verified only" checked={!!form.filters.onlyVerified} onChange={(v) => patchFilter({ onlyVerified: v })} />
              <Checkbox label="Active only" checked={!!form.filters.onlyActive} onChange={(v) => patchFilter({ onlyActive: v })} />
              <Checkbox label="Submitted a mock exam" checked={!!form.filters.submittedMockExam} onChange={(v) => patchFilter({ submittedMockExam: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Role">
                <select
                  className="input-field"
                  value={form.filters.role ?? 'all'}
                  onChange={(e) => patchFilter({ role: e.target.value as RecipientFilter['role'] })}
                >
                  <option value="all">All</option>
                  <option value="reviewee">Reviewees</option>
                  <option value="admin">Admins</option>
                </select>
              </Field>
              <Field label="Subscription">
                <select
                  className="input-field"
                  value={form.filters.subscriptionTier ?? 'all'}
                  onChange={(e) => patchFilter({ subscriptionTier: e.target.value as RecipientFilter['subscriptionTier'] })}
                >
                  <option value="all">All</option>
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                </select>
              </Field>
            </div>
            <Field label="Exam scope (for activity filters)">
              <select className="input-field" value={form.filters.examSlug ?? ''} onChange={(e) => patchFilter({ examSlug: e.target.value || null })}>
                <option value="">All exams</option>
                {exams.map((ex) => (
                  <option key={ex.slug} value={ex.slug}>
                    {ex.shortName}
                  </option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Signed up after">
                <input
                  type="date"
                  className="input-field"
                  value={form.filters.signedUpAfter?.slice(0, 10) ?? ''}
                  onChange={(e) => patchFilter({ signedUpAfter: e.target.value || null })}
                />
              </Field>
              <Field label="Signed up before">
                <input
                  type="date"
                  className="input-field"
                  value={form.filters.signedUpBefore?.slice(0, 10) ?? ''}
                  onChange={(e) => patchFilter({ signedUpBefore: e.target.value || null })}
                />
              </Field>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
              <button
                type="button"
                onClick={() => void runPreview()}
                disabled={previewing}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {previewing ? 'Counting...' : 'Preview recipients'}
              </button>
              {preview && <span className="text-sm font-semibold text-slate-800">{preview.total.toLocaleString()} recipient(s)</span>}
            </div>
            {preview && preview.sample.length > 0 && (
              <p className="text-xs text-slate-500">
                <span className="font-medium">Sample:</span> {preview.sample.map((s) => s.email).join(', ')}
                {preview.total > preview.sample.length ? `${(preview.total - preview.sample.length).toLocaleString()} more` : ''}
              </p>
            )}
            <p className="text-xs text-slate-400">Marketing consent is always enforced; unsubscribed users are excluded.</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
            <h2 className="text-sm font-semibold text-slate-700">Send a test</h2>
            <div className="flex gap-2">
              <input className="input-field flex-1" placeholder="you@example.com" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} />
              <button
                type="button"
                onClick={() => void sendTest()}
                disabled={!providerConfigured}
                className="rounded-md bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
              >
                Send test
              </button>
            </div>
            {!providerConfigured && <p className="text-xs text-rose-600">Selected provider has no credentials configured.</p>}
          </div>

          <Field label="Schedule (optional - leave blank to send immediately)">
            <input type="datetime-local" className="input-field" value={form.scheduledAt} onChange={(e) => patch({ scheduledAt: e.target.value })} />
          </Field>
          {
            campaign && ['queued', 'sending', 'scheduled'].includes(campaign.status) && (
              <button
                type="button"
                onClick={() => setPendingCancelCampaign(true)}
                className="rounded-md border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
              >
                Cancel campaign
              </button>
            )
          }
        </div>
      </div>
    </div>
  );
}
