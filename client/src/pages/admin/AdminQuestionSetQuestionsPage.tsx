import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi, type AdminQuestionSet } from '@/lib/adminApi';
import { useToastStore } from '@/stores/toastStore';
import { useAdminExamSubjects } from '@/hooks/useAdminExamSubjects';
import { DIFFICULTIES, DIFFICULTY_LABELS } from '@simtest/shared';
import Spinner from '@/components/Spinner';

interface QuestionRow {
  _id: string;
  subjectArea: string;
  difficulty: string;
  questionTextPreview?: string;
  publicationStatus?: string;
}
export default function AdminQuestionSetQuestionsPage() {
  const { id = '' } = useParams();
  const addToast = useToastStore((s) => s.addToast);
  const examSubjects = useAdminExamSubjects();
const [set, setSet] = useState<AdminQuestionSet | null>(null);
const [assigned, setAssigned] = useState<QuestionRow[]>([]);
const [pool, setPool] = useState<QuestionRow[]>([]);
const [loading, setLoading] = useState(true);
const [busy, setBusy] = useState(false);

const [poolSubject, setPoolSubject] = useState('');
const [poolDifficulty, setPoolDifficulty] = useState('');
const [poolSearch, setPoolSearch] = useState('');

const [selectedPool, setSelectedPool] = useState<Set<string>>(new Set());
const [selectedAssigned, setSelectedAssigned] = useState<Set<string>>(new Set());

const loadSet = useCallback(async () => {
  try {
    setSet(await adminApi.getQuestionSet(id));
  } catch {
    addToast('error', 'Could not load question set.');
  }
}, [id, addToast]);

const loadAssigned = useCallback(async () => {
  try {
    const res = await adminApi.listQuestions({ setId: id, limit: 200 });
    setAssigned(res.items as unknown as QuestionRow[]);
  } catch {
    setAssigned([]);
  }
}, [id]);

const loadPool = useCallback(async () => {
  try {
    const res = await adminApi.listQuestions({
      unassigned: true,
      publicationStatus: 'published',
      limit: 200,
      subjectArea: poolSubject || undefined,
      difficulty: poolDifficulty || undefined,
      search: poolSearch || undefined,
    });
    setPool(res.items as unknown as QuestionRow[]);
  } catch {
    setPool([]);
  }
}, [poolSubject, poolDifficulty, poolSearch]);

useEffect(() => {
  (async () => {
    setLoading(true);
    await Promise.all([loadSet(), loadAssigned(), loadPool()]);
    setLoading(false);
  })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [id]);

useEffect(() => {
  void loadPool();
}, [loadPool]);

const togglePool = (qid: string) =>
  setSelectedPool((prev) => {
    const next = new Set(prev);
    next.has(qid) ? next.delete(qid) : next.add(qid);
    return next;
  });
const toggleAssigned = (qid: string) =>
  setSelectedAssigned((prev) => {
    const next = new Set(prev);
    next.has(qid) ? next.delete(qid) : next.add(qid);
    return next;
  });

const refreshLists = async () => {
  await Promise.all([loadSet(), loadAssigned(), loadPool()]);
};

const addSelected = async () => {
  if (selectedPool.size === 0) return;
  setBusy(true);
  try {
    const res = await adminApi.updateSetQuestions(id, { add: [...selectedPool] });
    const skipped = res.skipped.length;
    addToast(skipped ? 'info' : 'success', `Added ${res.added} question(s)${skipped ? `}, ${skipped} skipped.` : '.'}`);
    setSelectedPool(new Set());
    await refreshLists();
  } catch {
    addToast('error', 'Could not add questions.');
  } finally {
    setBusy(false);
  }
};

const removeSelected = async () => {
  if (selectedAssigned.size === 0) return;
    setBusy(true);
    try {
      const res = await adminApi.updateSetQuestions(id, { remove: [...selectedAssigned] });
      addToast('success', `Removed ${res.removed} question(s).`);
      setSelectedAssigned(new Set());
      await refreshLists();
    } catch {
      addToast('error', 'Could not remove questions.');
    } finally {
      setBusy(false);
    }
};
const subjectLabel = useMemo(() => {
  const map = new Map(examSubjects.map((s) => [s.key, s.label]));
  return (key: string) => map.get(key) ?? key;
}, [examSubjects]);

if (loading)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/question-sets" className="text-xs font-semibold text-primary-600 hover:underline">
            ← Back to Question Sets
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">Manage Questions{set ? ` '${set.name}'` : ''}</h1>
          <p className="text-sm text-slate-500">Add published, unassigned questions to this set or remove them back to the pool. A question can belong to only one set.</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Available pool */}
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">Available pool ({pool.length})</h2>
            <button
              type="button"
              onClick={() => void addSelected()}
              disabled={busy || selectedPool.size === 0}
              className="rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50"
            >
              Add selected ({selectedPool.size})
            </button>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <select
              aria-label="Filter pool by subject"
              value={poolSubject}
              onChange={(e) => setPoolSubject(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs"
            >
            <option value="">All subjects</option>
            {examSubjects.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
            </select>
            <select
              aria-label="Filter pool by difficulty"
              value={poolDifficulty}
              onChange={(e) => setPoolDifficulty(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1 text-xs"
            >
            <option value="">All difficulties</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
            </select>
            <input
              aria-label="Search pool"
              value={poolSearch}
              onChange={(e) => setPoolSearch(e.target.value)}
              placeholder="Search..."
              className="rounded-md border border-slate-300 px-2 py-1 text-xs"
            />
            </div>
            <QuestionList rows={pool} selected={selectedPool} onToggle={togglePool} subjectLabel={subjectLabel} emptyText="No published, unassigned questions match." />
          </section>

          {/* Assigned */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">Assigned to set ({assigned.length})</h2>
              <button
                type="button"
                onClick={() => void removeSelected()}
                disabled={busy || selectedAssigned.size === 0}
                className="rounded-md border border-primary-300 px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-50"
              >
              Remove selected ({selectedAssigned.size})
              </button>
            </div>
            <QuestionList rows={assigned} selected={selectedAssigned} onToggle={toggleAssigned} subjectLabel={subjectLabel} emptyText="No questions assigned yet." />
          </section>
        </div>
      </div>
    );
}

function QuestionList({
  rows,
  selected,
  onToggle,
  subjectLabel,
  emptyText,
}: {
  rows: QuestionRow[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  subjectLabel: (key: string) => string;
  emptyText: string;
}) {
  if (rows.length === 0) {
    return <p className="mt-4 rounded-md border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">{emptyText}</p>;
  }
  return (
    <ul className="mt-3 max-h-[28rem] divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-100">
      {rows.map((q) => (
        <li key={q._id}>
          <label className="flex cursor-pointer items-start gap-2 px-2 py-2 hover:bg-slate-50">
            <input type="checkbox" className="mt-0.5" checked={selected.has(q._id)} onChange={() => onToggle(q._id)} />
            <span className="min-w-0">
              <span className="flex flex-wrap gap-1 text-[10px] font-medium">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{subjectLabel(q.subjectArea)}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">{q.difficulty}</span>
              </span>
              <span className="mt-1 block truncate text-xs text-slate-700">{q.questionTextPreview || '(no preview)'}</span>
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
