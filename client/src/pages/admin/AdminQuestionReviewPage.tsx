import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Spinner from '@/components/Spinner';
import MathText from '@/components/MathText';
import AnswerReview from '@/components/exam/AnswerReview';
import QuestionContentBlocks from '@/components/exam/QuestionContentBlocks';
import { adminApi } from '@/lib/adminApi';
import { getAdminExamSlug } from '@/stores/adminExamStore';
import { useToastStore } from '@/stores/toastStore';
import { canTransition, normalizePublicationStatus, PUBLICATION_STATUS_LABELS } from '@/lib/questionWorkflow';
import { DIFFICULTY_LABELS, type Passage, type Question, type QuestionPublicationStatus, QUESTION_TYPE_LABELS } from '@simtest/shared';

const BATCH_SIZE = 50;
const STATUS_ORDER: QuestionPublicationStatus[] = ['draft', 'in_review', 'published', 'archived'];

// Lazily-filled queue of question ids for the prev/next navigator, indexed by
// global position within the filtered list; persists across :id param changes.
interface QueueCache {
  ids: (string | undefined)[];
  total: number | null;
  loaded: Set<number>;
  status: string;
  subject: string;
}

function errMsg(e: unknown): string | undefined {
  return (e as { response?: { data?: { error?: string } } }).response?.data?.error;
}

interface WorkflowHistoryItem {
  _id: string;
  actorName: string | null;
  from: QuestionPublicationStatus | null;
  to: QuestionPublicationStatus | null;
  note: string;
  createdAt: string;
}
export default function AdminQuestionReviewPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
const indexParam = searchParams.get('index');
const globalIndex = indexParam !== null && Number.isFinite(Number(indexParam)) ? Number(indexParam) : null;
const statusFilter = searchParams.get('status') ?? '';
const subjectFilter = searchParams.get('subject') ?? '';

const [loading, setLoading] = useState(true);
const [question, setQuestion] = useState<Question | null>(null);
const [passage, setPassage] = useState<Passage | null>(null);
const [status, setStatus] = useState<QuestionPublicationStatus>('draft');
const [note, setNote] = useState('');
const [busyStatus, setBusyStatus] = useState<QuestionPublicationStatus | null>(null);
const [navBusy, setNavBusy] = useState(false);
const [total, setTotal] = useState<number | null>(null);
const [history, setHistory] = useState<WorkflowHistoryItem[]>([]);

// Unsaved draft notes per question id, kept so navigating away and back restores them.
const notesRef = useRef<Record<string, string>>({});

const queueRef = useRef<QueueCache>({
  ids: [],
  total: null,
  loaded: new Set(),
  status: statusFilter,
  subject: subjectFilter,
});

// Drop the cache when the filter context changes (a different queue).
if (queueRef.current.status !== statusFilter || queueRef.current.subject !== subjectFilter) {
  queueRef.current = { ids: [], total: null, loaded: new Set(), status: statusFilter, subject: subjectFilter };
}

const ensureBatch = useCallback(async (batchNum: number): Promise<void> => {
  const cache = queueRef.current;
  if (batchNum < 0 || cache.loaded.has(batchNum)) return;
  const result = await adminApi.listQuestions({
    page: batchNum + 1,
    limit: BATCH_SIZE,
    includeDeleted: false,
    subjectArea: cache.subject || undefined,
    publicationStatus: cache.status || undefined,
    sortBy: 'updatedAt',
    sortOrder: 'desc',
  });
  cache.total = result.total;
  cache.loaded.add(batchNum);
  result.items.forEach((item, i) => {
    cache.ids[batchNum * BATCH_SIZE + i] = item._id;
  });
  setTotal(result.total);
}, []);

const refreshHistory = useCallback(async (qid: string) => {
  try {
    const { items } = await adminApi.getQuestionWorkflowHistory(qid);
    setHistory(items);
  } catch {
    setHistory([]);
  }
}, []);

// Load the current question (and its passage) whenever the :id changes.
useEffect(() => {
  if (!id) return;
  let cancelled = false;
  setLoading(true);
  (async () => {
    try {
      const { question: q } = await adminApi.getQuestion(id);
      if (cancelled) return;
      setQuestion(q);
      setStatus(normalizePublicationStatus(q.publicationStatus));
      setNote(notesRef.current[id] ?? '');
      refreshHistory(id);
      if (q.type === 'passage_based' && q.passageId) {
        try {
          const { passage: p } = await adminApi.getPassage(q.passageId);
          if (!cancelled) setPassage(p);
        } catch {
          if (!cancelled) setPassage(null);
        }
      } else {
        setPassage(null);
      }
    } catch (e) {
      if (!cancelled) addToast('error', errMsg(e) ?? 'Could not load question.');
    } finally {
      if (!cancelled) setLoading(false);
    }
  })();
  return () => {
    cancelled = true;
  };
}, [id, addToast, refreshHistory]);

// Prime the batch containing the current position so the navigator knows
// the total and neighbouring ids.
useEffect(() => {
  if (globalIndex === null) return;
  ensureBatch(Math.floor(globalIndex / BATCH_SIZE)).catch(() => {
    /* navigator stays limited */
  });
}, [globalIndex, ensureBatch]);
const goToIndex = async (newIndex: number) => {
  if (newIndex < 0) return;
  setNavBusy(true);
  try {
    await ensureBatch(Math.floor(newIndex / BATCH_SIZE));
    const nextId = queueRef.current.ids[newIndex];
    if (!nextId) {
      addToast('info', 'No more questions in this queue.');
      return;
    }
    const params = new URLSearchParams({ index: String(newIndex) });
    if (statusFilter) params.set('status', statusFilter);
    if (subjectFilter) params.set('subject', subjectFilter);
    navigate(`/admin/questions/${nextId}/review?${params.toString()}`, { replace: true });
  } catch (e) {
    addToast('error', errMsg(e) ?? 'Could not load the next question.');
  } finally {
    setNavBusy(false);
  }
};

const changeStatus = async (target: QuestionPublicationStatus) => {
  if (!id || !canTransition(status, target)) return;
  setBusyStatus(target);
  try {
    await adminApi.transitionQuestionWorkflow(id, target, note.trim() || undefined);
    setStatus(target);
    setNote('');
    delete notesRef.current[id];
    refreshHistory(id);
    addToast('success', `Question moved to ${PUBLICATION_STATUS_LABELS[target]}.`);
  } catch (e) {
    addToast('error', errMsg(e) ?? 'Status change failed.');
  } finally {
    setBusyStatus(null);
  }
};

const hasNavigator = globalIndex !== null;
const canPrev = hasNavigator && globalIndex > 0;
const canNext = hasNavigator && total !== null && globalIndex < total - 1;

if (loading)
  return (
    <div className="flex justify-center py-20">
      <Spinner />
    </div>
  );
if (!question) return <div className="py-20 text-center text-slate-500">Question not found.</div>;
return (
    <div className="space-y-4">
<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
  <button type="button" onClick={() => navigate('/admin/questions/workflow')} className="text-sm text-slate-600 hover:underline">
    ← Back to workflow
  </button>
  {hasNavigator && (
    <div className="flex items-center gap-3 text-sm">
      <button
        type="button"
        onClick={() => goToIndex(globalIndex - 1)}
        disabled={!canPrev || navBusy}
        className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        ← Previous
      </button>
      <span className="text-slate-500">
        {globalIndex + 1}
        {total !== null ? ` of ${total}` : ''}
      </span>
      <button
        type="button"
        onClick={() => goToIndex(globalIndex + 1)}
        disabled={!canNext || navBusy}
        className="rounded-md border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        Next →
      </button>
    </div>
  )}
</div>

<div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
  <div className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2 text-sm">
      <span className="text-slate-500">Current status:</span>
      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{PUBLICATION_STATUS_LABELS[status]}</span>
    </div>
    <div className="flex flex-wrap gap-2">
      {STATUS_ORDER.map((target) => (
        <button
          key={target}
          type="button"
          onClick={() => changeStatus(target)}
          disabled={!canTransition(status, target) || busyStatus !== null}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {busyStatus === target ? 'Working...' : PUBLICATION_STATUS_LABELS[target]}
        </button>
      ))}
    </div>
  </div>
  <textarea
    value={note}
    onChange={(e) => {
      setNote(e.target.value);
      if (id) notesRef.current[id] = e.target.value;
    }}
    rows={2}
    placeholder="Optional review note (recorded with the status change)..."
    className="mt-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
  />
</div>
<div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap gap-2 text-[11px] font-medium text-slate-600">
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{QUESTION_TYPE_LABELS[question.type] ?? question.type}</span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{question.subjectArea}</span>
          {question.subtopic && <span className="rounded-full bg-slate-100 px-2 py-0.5">{question.subtopic}</span>}
          <span className="rounded-full bg-slate-100 px-2 py-0.5">{DIFFICULTY_LABELS[question.difficulty] ?? question.difficulty}</span>
        </div>

        {passage && (
          <div className="mb-4 rounded-md border border-slate-200 bg-slate-50 p-4">
            {passage.title && <h3 className="mb-2 text-sm font-bold text-slate-700">{passage.title}</h3>}
            {passage.content && (
              <div className="prose prose-slate max-w-none text-slate-800">
                <MathText>{passage.content}</MathText>
              </div>
            )}
            <QuestionContentBlocks blocks={passage.contentBlocks} examSlug={getAdminExamSlug()} />
          </div>
        )}

        <QuestionContentBlocks blocks={question.contentBlocks} examSlug={getAdminExamSlug()} />

        <div className="prose prose-slate mt-2 max-w-none text-slate-900">
          <MathText>{question.questionText}</MathText>
        </div>

        <AnswerReview
          type={question.type}
          choices={question.choices}
          matchPrompts={question.matchPrompts}
          correctAnswer={question.correctAnswer}
          correctAnswers={question.correctAnswers}
          correctOrder={question.correctOrder}
          correctMatches={question.correctMatches}
          userAnswer={null}
        />

        {question.rationale && (
          <div className="mt-4 rounded-md bg-primary-50 p-3 text-sm text-primary-900">
            <strong className="block">Rationale</strong>
            <MathText>{question.rationale}</MathText>
          </div>
        )}

        {question.source && <p className="mt-3 text-xs text-slate-500">Source: {question.source}</p>}
        {question.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {question.tags.map((t) => (
              <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                {t}
              </span>
            ))}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-700">Status history</h3>
          <ul className="space-y-2">
            {history.map((h) => (
              <li key={h._id} className="flex flex-col gap-1 rounded-md border border-slate-100 bg-slate-50 p-3 text-sm sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <span className="font-medium text-slate-700">
                    {h.from ? PUBLICATION_STATUS_LABELS[h.from] : '-'} → {h.to ? PUBLICATION_STATUS_LABELS[h.to] : '-'}
                  </span>
                  {h.note && <p className="mt-1 whitespace-pre-wrap text-slate-600">{h.note}</p>}
                </div>
                <div className="shrink-0 text-xs text-slate-500 sm:text-right">
                  {h.actorName && <div>{h.actorName}</div>}
                  <div>{new Date(h.createdAt).toLocaleString()}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
</div>
  );
}
