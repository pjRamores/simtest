import { useEffect, useMemo, useState } from 'react';
import { DEFAULT_EXAM_SCORING, EXAM_CATEGORIES, EXAM_CATEGORY_LABELS, type ExamCategory, type ExamScoringConfig, listExams, type ScoringMode } from '@simtest/shared';
import Spinner from '@/components/Spinner';
import { adminApi } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';

const MODES: { value: ScoringMode; label: string }[] = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'raw', label: 'Raw points' },
  { value: 'scaled', label: 'Scaled score' },
];

type OverrideMap = Record<string, ExamScoringConfig>;

function withDefaults(partial: Partial<ExamScoringConfig> | undefined): ExamScoringConfig {
  return { ...DEFAULT_EXAM_SCORING, ...(partial ?? {}) };
}
export default function AdminScoringPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
const [globalCfg, setGlobalCfg] = useState<ExamScoringConfig>(DEFAULT_EXAM_SCORING);
const [byCategory, setByCategory] = useState<OverrideMap>({});
const [byExam, setByExam] = useState<OverrideMap>({});
const [examToAdd, setExamToAdd] = useState('');

const exams = useMemo(() => listExams(), []);
const examName = useMemo(() => {
  const map = new Map(exams.map((e) => [e.slug, e.name]));
  return (slug: string) => map.get(slug) ?? slug;
}, [exams]);

useEffect(() => {
  (async () => {
    try {
      const settings = await adminApi.getSettings();
      setGlobalCfg(withDefaults(settings.scoring));
      const cat: OverrideMap = {};
      for (const [k, v] of Object.entries(settings.scoringByCategory ?? {})) cat[k] = withDefaults(v);
      setByCategory(cat);
      const ex: OverrideMap = {};
      for (const [k, v] of Object.entries(settings.scoringByExam ?? {})) ex[k] = withDefaults(v);
      setByExam(ex);
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      addToast('error', msg ?? 'Could not load scoring settings.');
    } finally {
      setLoading(false);
    }
  })();
}, [addToast]);

const save = async () => {
  setSaving(true);
  try {
    await adminApi.saveSettings({
      scoring: globalCfg,
      scoringByCategory: byCategory,
      scoringByExam: byExam,
    });
    addToast('success', 'Scoring settings saved.');
  } catch (e) {
    const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
    addToast('error', msg ?? 'Save failed.');
  } finally {
    setSaving(false);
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
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Exam Scoring</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure how exams are scored. The global default applies to every exam; a category override applies to all exams in that category; a per-exam override takes highest precedence.
        </p>
      </div>
      <button type="button" onClick={save} disabled={saving} className="btn-primary !px-5 !py-2 text-sm disabled:opacity-60">
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </div>

    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Global default</h2>
      <ScoringEditor value={globalCfg} onChange={setGlobalCfg} />
    </section>

    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Category overrides</h2>
      <p className="mt-0.5 text-xs text-slate-500">Toggle a category to override the global default for it.</p>
      <div className="mt-3 space-y-3">
        {EXAM_CATEGORIES.map((category: ExamCategory) => {
          const catCfg = byCategory[category];
          const active = catCfg !== undefined;
          return (
            <div key={category} className="rounded-lg border border-slate-100 p-3">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => {
                    setByCategory((prev) => {
                      const next = { ...prev };
                      if (e.target.checked) next[category] = { ...globalCfg };
                      else delete next[category];
                      return next;
                    });
                  }}
                />
                <span className="text-sm font-medium text-slate-700">{EXAM_CATEGORY_LABELS[category]}</span>
              </label>
              {catCfg && <ScoringEditor value={catCfg} onChange={(cfg) => setByCategory((prev) => ({ ...prev, [category]: cfg }))} />}
            </div>
          );
        })}
      </div>
    </section>

    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">Per-exam overrides</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <select value={examToAdd} onChange={(e) => setExamToAdd(e.target.value)} className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Add an exam...</option>
          {exams
            .filter((e) => !(e.slug in byExam))
            .map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.name}
              </option>
            ))}
        </select>
        <button
          type="button"
          disabled={!examToAdd}
          onClick={() => {
            setByExam((prev) => ({ ...prev, [examToAdd]: { ...globalCfg } }));
            setExamToAdd('');
          }}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <div className="mt-3 space-y-3">
        {Object.keys(byExam).length === 0 && <p className="text-xs text-slate-400">No per-exam overrides.</p>}
        {Object.entries(byExam).map(([slug, exCfg]) => (
          <div key={slug} className="rounded-lg border border-slate-100 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">{examName(slug)}</span>
              <button
                type="button"
                onClick={() =>
                  setByExam((prev) => {
                    const next = { ...prev };
                    delete next[slug];
                    return next;
                  })
                }
                className="rounded-md border border-primary-200 px-2 py-1 text-xs text-primary-600 hover:bg-primary-50"
              >
                Remove
              </button>
            </div>
            <ScoringEditor value={exCfg} onChange={(cfg) => setByExam((prev) => ({ ...prev, [slug]: cfg }))} />
          </div>
        ))}
      </div>
    </section>
  </div>
);
}

function NumberField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <label className="text-xs text-slate-600">
      {label}
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none"
      />
    </label>
  );
}

function ScoringEditor({ value, onChange }: { value: ExamScoringConfig; onChange: (cfg: ExamScoringConfig) => void }) {
  const set = (patch: Partial<ExamScoringConfig>) => onChange({ ...value, ...patch });
  return (
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
      <label className="text-xs text-slate-600">
        Mode
        <select value={value.mode} onChange={(e) => set({ mode: e.target.value as ScoringMode })} className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm">
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <NumberField label="Correct" value={value.correct} step={0.25} onChange={(n) => set({ correct: n })} />
      <NumberField label="Incorrect" value={value.incorrect} step={0.25} onChange={(n) => set({ incorrect: n })} />
      <NumberField label="Unanswered" value={value.unanswered} step={0.25} onChange={(n) => set({ unanswered: n })} />
      {value.mode !== 'scaled' && <NumberField label="Passing %" value={value.passingPercentage} onChange={(n) => set({ passingPercentage: n })} />}
      {value.mode === 'scaled' && (
        <>
          <NumberField label="Scaled min" value={value.scaledMin ?? 100} onChange={(n) => set({ scaledMin: n })} />
          <NumberField label="Scaled max" value={value.scaledMax ?? 1000} onChange={(n) => set({ scaledMax: n })} />
          <NumberField label="Scaled pass" value={value.scaledPassing ?? 700} onChange={(n) => set({ scaledPassing: n })} />
        </>
      )}
    </div>
  );
}
