import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_EXAM_TEMPLATE_ID, EXAM_TEMPLATE_METADATA, type ExamCategory, EXAM_CATEGORY_DESCRIPTIONS, EXAM_CATEGORY_LABELS, listExamsByCategory } from '@simtest/shared';
import Spinner from '@/components/Spinner';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { isAxiosError } from 'axios';
/**
 * Admin control for which exams and categories appear in the public hub.
 *
 * Toggling a category off hides the whole category (and all its exams);
 * toggling an individual exam off hides just that exam. Disabled exams are
 * removed from the hub and blocked for non-admin visitors. Persisted in
 * `PlatformSettings.exams` via the standard settings endpoint.
 */
export default function AdminExamCatalogPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [disabledSlugs, setDisabledSlugs] = useState<Set<string>>(new Set());
  const [disabledCategories, setDisabledCategories] = useState<Set<string>>(new Set());
  const [comingSoonSlugs, setComingSoonSlugs] = useState<Set<string>>(new Set());
  const [templateDefault, setTemplateDefault] = useState<string>(DEFAULT_EXAM_TEMPLATE_ID);
  const [templateByCategory, setTemplateByCategory] = useState<Record<string, string>>({});
  const [templateBySlug, setTemplateBySlug] = useState<Record<string, string>>({});
  const [publishing, setPublishing] = useState(false);
  const [lastPublished, setLastPublished] = useState<string | null>(null);
const groups = useMemo(() => listExamsByCategory(), []);

useEffect(() => {
  (async () => {
    try {
      const settings = await adminApi.getSettings();
      setDisabledSlugs(new Set(settings.exams?.disabledSlugs ?? []));
      setDisabledCategories(new Set(settings.exams?.disabledCategories ?? []));
      setComingSoonSlugs(new Set(settings.exams?.comingSoonSlugs ?? []));
      const templates = settings.exams?.templates;
      setTemplateDefault(templates?.default ?? DEFAULT_EXAM_TEMPLATE_ID);
      setTemplateByCategory({ ...(templates?.byCategory ?? {}) });
      setTemplateBySlug({ ...(templates?.bySlug ?? {}) });
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not load exam catalog settings.');
    } finally {
      setLoading(false);
    }
  })();
}, [addToast]);

const toggleCategory = (category: ExamCategory) => {
  setDisabledCategories((prev) => {
    const next = new Set(prev);
    if (next.has(category)) next.delete(category);
    else next.add(category);
    return next;
  });
};

const toggleExam = (slug: string) => {
  setDisabledSlugs((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });
};

const toggleComingSoon = (slug: string) => {
  setComingSoonSlugs((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });
};

const setSlugTemplate = (slug: string, id: string) => {
  setTemplateBySlug((prev) => {
    const next = { ...prev };
    if (id) next[slug] = id;
    else delete next[slug];
    return next;
  });
};

const save = async () => {
  setSaving(true);
  try {
    await adminApi.saveSettings({
      exams: {
        disabledSlugs: Array.from(disabledSlugs),
        disabledCategories: Array.from(disabledCategories),
        comingSoonSlugs: Array.from(comingSoonSlugs),
        templates: {
          default: templateDefault,
          byCategory: templateByCategory,
          bySlug: templateBySlug,
        },
      },
    });
    addToast('success', 'Exam catalog updated.');
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Save failed.');
  } finally {
    setSaving(false);
  }
};
const publishStaticCatalog = async () => {
  setPublishing(true);
  try {
    const data = await adminApi.publishExamCatalog();
    if (data?.payload) {
      const json = JSON.stringify(data.payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exam-catalog-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setLastPublished(new Date().toISOString());
      addToast('success', `Exam catalog published! ${data.contentSize} bytes. Save to client/public/data/exam-catalog.json`);
    }
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 401) {
      addToast('error', 'Admin session expired. Please sign in again.');
      return;
    }
    addToast('error', 'Failed to publish exam catalog.');
  } finally {
    setPublishing(false);
  }
};

if (loading)
  return (
    <div className="flex justify-center py-20">
      <Spinner />
    </div>
  );
return (
    <div className="space-y-6">
<section className="rounded-xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
  <div className="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 className="text-sm font-semibold text-amber-900">Publish Static Exam Catalog</h2>
      <p className="mt-1 text-xs text-amber-800">
        Export the exam visibility snapshot (hidden exams, hidden categories, and coming-soon flags) for static delivery. The hub reads this file to render the catalog without a runtime API call. <strong>Save your changes first</strong>, then download and commit the file to <code>client/public/data/exam-catalog.json</code>.
      </p>
      {lastPublished && (
        <p className="mt-1 text-xs text-amber-700">
          Last published: <time>{new Date(lastPublished).toLocaleString()}</time>
        </p>
      )}
    </div>
    <button type="button" onClick={publishStaticCatalog} disabled={publishing} className="btn-primary !px-4 !py-2 text-sm disabled:opacity-60">
      {publishing ? 'Publishing...' : 'Publish snapshot'}
    </button>
  </div>
</section>

<div className="flex flex-wrap items-center justify-between gap-3">
  <div>
    <h1 className="text-xl font-bold text-slate-900">Exam Catalog</h1>
    <p className="mt-1 text-sm text-slate-500">
      Control which exams and categories appear in the public hub. Hidden items are removed from visitors and blocked on direct links (admins can still preview them). "Coming soon" keeps an exam listed but locked with a coming-soon call-to-action.
    </p>
    </div>
    <button type="button" onClick={save} disabled={saving} className="btn-primary !px-5 !py-2 text-sm disabled:opacity-60">
      {saving ? 'Saving...' : 'Save changes'}
    </button>
    </div>

<section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div>
      <h2 className="text-sm font-semibold text-slate-900">Exam experience template</h2>
      <p className="mt-0.5 text-xs text-slate-500">
        Choose the layout used while taking an exam and reviewing answers. Set a global default here; override it per category or per exam below. Publish the snapshot after saving for changes to take effect.
      </p>
    </div>
    <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
      Default template
      <TemplateSelect value={templateDefault} onChange={setTemplateDefault} />
    </label>
  </div>
</section>
<div className="space-y-5">
  {groups.map(({ category, exams }) => {
    const categoryOff = disabledCategories.has(category);
    return (
      <section key={category} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">{EXAM_CATEGORY_LABELS[category]}</h2>
            <p className="mt-0.5 text-xs text-slate-500">{EXAM_CATEGORY_DESCRIPTIONS[category]}</p>
          </div>
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-5 gap-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
              Template
              <TemplateSelect
                value={templateByCategory[category] ?? ''}
                onChange={(id) => setTemplateByCategory(prev => { const next = {...prev}; next[category] = id; return next; })}
                inheritLabel={`Default (${templateLabel(templateDefault)})`}
              />
            </label>
            <CatalogToggle label={categoryOff ? 'Category hidden' : 'Category visible'} checked={!categoryOff} onChange={() => toggleCategory(category)} />
          </div>
        </div>

        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {exams.map((exam) => {
            const examOff = disabledSlugs.has(exam.slug);
            const effectivelyHidden = categoryOff || examOff;
            const comingSoon = comingSoonSlugs.has(exam.slug);
            return (
              <li key={exam.slug} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
                    <span
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold text-white"
                      style={{ backgroundColor: exam.theme.primary[600] }}
                    >
                      {exam.shortName.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="truncate">{exam.name}</span>
                    {!exam.isFullyImplemented && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">Stub</span>}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                     /{exam.slug}
                    {effectivelyHidden ? (
                      <span className="ml-2 font-medium text-amber-600">{categoryOff ? 'Hidden by category' : 'Hidden'}</span>
                    ) : comingSoon ? (
                      <span className="ml-2 font-medium text-sky-600">Coming soon</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-5 gap-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    Template
                    <TemplateSelect
                      value={templateBySlug[exam.slug] ?? ''}
                      onChange={(id) => setSlugTemplate(exam.slug, id)}
                      inheritLabel={`Inherit (${templateLabel(templateByCategory[category] ?? templateDefault)}`}
                    />
                  </label>
                  <CatalogToggle label="Coming soon" checked={comingSoon} disabled={effectivelyHidden} onChange={() => toggleComingSoon(exam.slug)} />
                  <CatalogToggle label={examOff ? 'Hidden' : 'Visible'} checked={!examOff} disabled={categoryOff} onChange={() => toggleExam(exam.slug)} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  })}
</div>
</div>
);
}
/** Human-readable name for a template id (falls back to the id). */
function templateLabel(id: string): string {
  return EXAM_TEMPLATE_METADATA.find((t) => t.id === id)?.name ?? id;
}

/**
 * Template picker. An empty value means "inherit" from the higher level
 * (per-exam inherits category/default; per-category inherits the global
 * default). Omit `inheritLabel` to hide the inherit option (global default).
 */
function TemplateSelect({ value, onChange, inheritLabel }: { value: string; onChange: (id: string) => void; inheritLabel?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      title={EXAM_TEMPLATE_METADATA.find((t) => t.id === value)?.description}
      className="max-w-[9rem] truncate rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-normal text-slate-700 focus:border-primary-500 focus:outline-none focus:ring-1 sm:max-w-[12rem]
      focus:ring-primary-500"
    >
      {inheritLabel && <option value="">{inheritLabel}</option>}
      {EXAM_TEMPLATE_METADATA.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}

function CatalogToggle({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: () => void }) {
  return (
    <label className={`flex shrink-0 items-center gap-2 text-xs font-medium ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}>
      <span className={checked ? 'text-emerald-600' : 'text-slate-400'}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={onChange}
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${checked ? 'bg-emerald-500' : 'bg-slate-300'}${disabled ? 'cursor-not-allowed' : ''}`}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${checked ? 'translate-x-4' : 'translate-x-0.5'}`} />
      </button>
    </label>
  );
}
