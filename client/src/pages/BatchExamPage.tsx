import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { type SubjectArea } from '@simtest/shared';
import { useExam } from '@/components/Spinner';
import Spinner from '@/components/Spinner';
import { useExamStore } from '@/stores/examStore';
import { useToastStore } from '@/stores/toastStore';
import SectionedExamLayout from './exam-layouts/SectionedExamLayout';

interface SubjectBatch {
  subject: SubjectArea;
  indices: number[];
  timeLimitMinutes: number;
}

interface BatchRuntime {
  currentBatchIdx: number;
  spentByBatch: Record<number, number>;
}

const BATCH_RUNTIME_PREFIX = 'upcat_exam_batch_runtime_v1';

function runtimeKey(sessionId: string): string {
  return `${BATCH_RUNTIME_PREFIX}:${sessionId}`;
}

function loadBatchRuntime(sessionId: string): BatchRuntime | null {
  if (typeof window === 'undefined') return null;
  try {
    const key = runtimeKey(sessionId);
    const raw = sessionStorage.getItem(key) ?? localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BatchRuntime;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      currentBatchIdx: Number.isFinite(parsed.currentBatchIdx) ? parsed.currentBatchIdx : 0,
      spentByBatch: parsed.spentByBatch ?? {},
    };
  } catch {
    return null;
  }
}

function persistBatchRuntime(sessionId: string, runtime: BatchRuntime): void {
  if (typeof window === 'undefined') return;
  const key = runtimeKey(sessionId);
  const serialized = JSON.stringify(runtime);
  sessionStorage.setItem(key, serialized);
  localStorage.setItem(key, serialized);
}

function clearBatchRuntime(sessionId: string): void {
  if (typeof window === 'undefined') return;
  const key = runtimeKey(sessionId);
  sessionStorage.removeItem(key);
  localStorage.removeItem(key);
}

function deriveSpentByBatchFromElapsedSeconds(batches: SubjectBatch[], elapsedSeconds: number): Record<number, number> {
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds));
  let remaining = safeElapsed;
  const spend: Record<number, number> = {};

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    if (!batch) continue;
    const allotted = Math.max(0, Math.round(batch.timeLimitMinutes * 60));
    const used = Math.min(allotted, Math.max(0, remaining));
    spend[i] = used;
    remaining -= used;
  }

  return spend;
}

function deriveCurrentBatchIndexFromElapsedSeconds(batches: SubjectBatch[], elapsedSeconds: number): number {
  const safeElapsed = Math.max(0, Math.floor(elapsedSeconds));
  let consumed = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    if (!batch) continue;
    const allotted = Math.max(0, Math.round(batch.timeLimitMinutes * 60));
    consumed += allotted;
    if (safeElapsed < consumed) return i;
  }

  return Math.max(0, batches.length - 1);
}
export default function BatchExamPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
const {
  init,
  reset,
  totalQuestions,
  timeLimit,
  subjectTimeLimits,
  startedAt,
  states,
  currentIndex,
  setCurrent,
  setAnswer,
  toggleFlag,
  tick,
  submit,
  loaded,
  loading,
  submitting,
  error,
  timerExtensionMs,
  isPaused,
  pausedAt,
  pauseSession,
  resumeSession,
  ensureLoaded,
} = useExamStore();

const exam = useExam();
const subjectLabel = useCallback((key: string) => exam.subjects.find((s) => s.key === key)?.label ?? key, [exam]);

const [confirmSubmit, setConfirmSubmit] = useState(false);
const [confirmProceed, setConfirmProceed] = useState(false);
const [showTimeoutDialog, setShowTimeoutDialog] = useState(false);
const [timeoutTargetBatch, setTimeoutTargetBatch] = useState<number | null>(null);
const [currentBatchIdx, setCurrentBatchIdx] = useState(0);
const [spentByBatch, setSpentByBatch] = useState<Record<number, number>>({});
const [submitBlocking, setSubmitBlocking] = useState(false);

const submitInFlight = useRef(false);
const [pauseInFlight, setPauseInFlight] = useState(false);
const pauseInFlightRef = useRef(false);
const handleResumeRef = useRef<() => Promise<void>>(async () => {});
const shouldAutoResume = useMemo(() => new URLSearchParams(location.search).get('resume') === '1', [location.search]);
const hydratedFromPersistedRuntimeRef = useRef(false);

useEffect(() => {
  if (!sessionId) return;
  void init(sessionId);
}, [sessionId, init]);

const subjectBatches: SubjectBatch[] = useMemo(() => {
  const grouped = new Map<SubjectArea, number[]>();

  for (let i = 0; i < states.length; i++) {
    const s = states[i];
    if (!s) continue;
    const existing = grouped.get(s.subjectArea);
    if (existing) existing.push(i);
    else grouped.set(s.subjectArea, [i]);
  }

  const totalCount = Math.max(1, states.length);
  const totalSeconds = Math.max(0, Math.round(timeLimit * 60));

  return Array.from(grouped.entries()).map(([subject, indices]) => {
    // Prefer admin-configured per-subject time; fall back to proportional
    // allocation for legacy sessions without per-subject limits.
    const configuredMinutes = Number(subjectTimeLimits?.[subject] ?? 0);
    if (Number.isFinite(configuredMinutes) && configuredMinutes > 0) {
      return {
        subject,
        indices,
        timeLimitMinutes: Math.max(1, Math.ceil(configuredMinutes)),
      };
    }
    const subjectSeconds = Math.max(60, Math.round((indices.length / totalCount) * totalSeconds));
    return {
      subject,
      indices,
      timeLimitMinutes: Math.max(1, Math.ceil(subjectSeconds / 60)),
    };
  });
}, [states, timeLimit, subjectTimeLimits]);

const currentBatch = subjectBatches[currentBatchIdx] ?? null;
const isLastBatch = currentBatch ? currentBatchIdx === subjectBatches.length - 1 : false;

useEffect(() => {
  if (!sessionId) return;
  const runtime = loadBatchRuntime(sessionId);
  if (!runtime) return;
  hydratedFromPersistedRuntimeRef.current = true;
  setCurrentBatchIdx(runtime.currentBatchIdx);
  setSpentByBatch(runtime.spentByBatch ?? {});
}, [sessionId]);
const effectiveElapsedSeconds = useMemo(() => {
  if (!startedAt) return 0;
  const elapsed = Math.floor((Date.now() - startedAt) / 1000);
  let pausedExtension = Math.round(Math.max(0, timerExtensionMs) / 1000);
  // Also subtract the current pause duration (not yet reflected in timerExtensionMs
  // because that only updates on resume).
  if (isPaused && pausedAt) {
    pausedExtension += Math.round(Math.max(0, Date.now() - pausedAt) / 1000);
  }
  return Math.max(0, elapsed - pausedExtension);
}, [startedAt, timerExtensionMs, isPaused, pausedAt]);

useEffect(() => {
  // If we already loaded a persisted runtime from storage, never overwrite it
  // with an elapsed-time derivation. The stored value is the frozen source of
  // truth for paused sessions and prevents a React same-commit race where this
  // effect fires before the state update from loadBatchRuntime takes effect.
  if (hydratedFromPersistedRuntimeRef.current) return;
  if (subjectBatches.length === 0 || Object.keys(spentByBatch).length > 0) return;

  const derivedSpent = deriveSpentByBatchFromElapsedSeconds(subjectBatches, effectiveElapsedSeconds);
  if (Object.keys(derivedSpent).length === 0) return;

  setSpentByBatch(derivedSpent);
  setCurrentBatchIdx(deriveCurrentBatchIndexFromElapsedSeconds(subjectBatches, effectiveElapsedSeconds));
}, [subjectBatches, spentByBatch, effectiveElapsedSeconds]);

useEffect(() => {
  if (subjectBatches.length === 0) return;
  setCurrentBatchIdx((prev) => Math.min(Math.max(prev, 0), subjectBatches.length - 1));
}, [subjectBatches.length]);

useEffect(() => {
  if (!sessionId) return;
  // Guard: never write an empty spentByBatch to storage — that would overwrite
  // a valid stored runtime with blank data (the initial React state before
  // loadBatchRuntime has had a chance to apply its state update).
  if (Object.keys(spentByBatch).length === 0) return;
  persistBatchRuntime(sessionId, { currentBatchIdx, spentByBatch });
}, [sessionId, currentBatchIdx, spentByBatch]);

useEffect(() => {
  if (!currentBatch) return;
  const idxInside = currentBatch.indices.indexOf(currentIndex);
  if (idxInside >= 0) return;
  const batchFromCurrentIndex = subjectBatches.findIndex((b) => b.indices.includes(currentIndex));
  if (batchFromCurrentIndex >= 0 && batchFromCurrentIndex !== currentBatchIdx) {
    setCurrentBatchIdx(batchFromCurrentIndex);
    return;
  }
  const first = currentBatch.indices[0];
  if (typeof first === 'number') setCurrent(first);
}, [currentBatch, currentBatchIdx, currentIndex, setCurrent, subjectBatches]);

useEffect(() => {
  if (!currentBatch) return;

  const currentPos = currentBatch.indices.indexOf(currentIndex);
  if (currentPos < 0) return;

  const prev = currentBatch.indices[currentPos - 1];
  const next = currentBatch.indices[currentPos + 1];

  if (typeof prev === 'number') {
    void ensureLoaded(prev);
  }
  if (typeof next === 'number') {
    void ensureLoaded(next);
  }
}, [currentBatch, currentIndex, ensureLoaded]);

useEffect(() => {
  if (!currentBatch || isPaused || submitBlocking) return;
  const id = window.setInterval(() => {
    tick(1);
    setSpentByBatch((prev) => ({
      ...prev,
      [currentBatchIdx]: (prev[currentBatchIdx] ?? 0) + 1,
    }));
  }, 1000);
  return () => window.clearInterval(id);
}, [currentBatch, currentBatchIdx, isPaused, submitBlocking, tick]);

const remainingSeconds = useMemo(() => {
  if (!currentBatch) return 0;
  const allotted = Math.round(currentBatch.timeLimitMinutes * 60);
  const spent = spentByBatch[currentBatchIdx] ?? 0;
  return Math.max(0, allotted - spent);
}, [currentBatch, currentBatchIdx, spentByBatch]);

useEffect(() => {
  if (!currentBatch || isPaused || remainingSeconds > 0 || showTimeoutDialog) return;
  setTimeoutTargetBatch(currentBatchIdx);
  setShowTimeoutDialog(true);
}, [currentBatch, currentBatchIdx, isPaused, remainingSeconds, showTimeoutDialog]);
const doSubmit = useCallback(async () => {
  if (!sessionId || submitInFlight.current) return;
  submitInFlight.current = true;
  flushSync(() => {
    setSubmitBlocking(true);
    setConfirmSubmit(false);
    setShowTimeoutDialog(false);
    setConfirmProceed(false);
  });
  try {
    await submit();
    clearBatchRuntime(sessionId);
    addToast('success', 'Exam submitted!');
    reset();
    navigate(`/results/${sessionId}`, { replace: true });
  } catch {
    addToast('error', 'Submission failed. Please try again.');
    submitInFlight.current = false;
    setSubmitBlocking(false);
  }
}, [sessionId, submit, addToast, reset, navigate]);

const moveToNextSubject = useCallback(() => {
  if (!currentBatch || isLastBatch) return;
  const next = currentBatchIdx + 1;
  const nextBatch = subjectBatches[next];
  if (!nextBatch || nextBatch.indices.length === 0) return;
  const firstNextIndex = nextBatch.indices[0];
  if (typeof firstNextIndex !== 'number') return;
// Reset spent time for the next batch so it starts fresh from its full allotment.
setSpentByBatch((prev) => ({ ...prev, [next]: 0 }));
setCurrentBatchIdx(next);
setCurrent(firstNextIndex);
}, [currentBatch, isLastBatch, currentBatchIdx, subjectBatches, setCurrent]);

const handlePause = useCallback(async () : Promise<boolean> => {
  if (pauseInFlightRef.current) return false;
  pauseInFlightRef.current = true;
  setPauseInFlight(true);
  try {
    if (!isPaused) await pauseSession();
    addToast('info', 'Exam paused.');
    return true;
  } catch {
    addToast('error', 'Could not pause exam.');
    return false;
  } finally {
    pauseInFlightRef.current = false;
    setPauseInFlight(false);
  }
}, [isPaused, pauseSession, addToast]);

const handleResume = useCallback(async () => {
  if (pauseInFlightRef.current) return;
  pauseInFlightRef.current = true;
  setPauseInFlight(true);
  try {
    await resumeSession();
    addToast('success', 'Exam resumed.');
  } catch {
    addToast('error', 'Could not resume exam.');
  } finally {
    pauseInFlightRef.current = false;
    setPauseInFlight(false);
  }
}, [resumeSession, addToast]);

useEffect(() => {
  handleResumeRef.current = handleResume;
}, [handleResume]);

const handlePauseAndExit = useCallback(async () => {
  const ok = await handlePause();
  if (!ok) return;
  navigate('/dashboard');
}, [handlePause, navigate]);

useEffect(() => {
  if (!shouldAutoResume || !isPaused) return;
  void handleResumeRef.current();
}, [shouldAutoResume, isPaused]);

const currentState = states[currentIndex] ?? null;
const currentQuestion = currentState ? loaded[currentState.questionId] : null;
const indexInBatch = currentBatch ? currentBatch.indices.indexOf(currentIndex) : -1;

const canGoPrevInSubject = indexInBatch > 0;
const canGoNextInSubject = currentBatch ? indexInBatch >= 0 && indexInBatch < currentBatch.indices.length - 1 : false;

function goPrevInSubject() {
  if (!currentBatch || !canGoPrevInSubject) return;
  const target = currentBatch.indices[indexInBatch - 1];
  if (typeof target === 'number') setCurrent(target);
}

function goNextInSubject() {
  if (!currentBatch || !canGoNextInSubject) return;
  const target = currentBatch.indices[indexInBatch + 1];
  if (typeof target === 'number') setCurrent(target);
}
if (loading) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

if (error) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-2x1 font-semibold text-slate-900">Exam unavailable</h1>
      <p className="mt-2 text-sm text-slate-600">{error}</p>
      <button type="button" onClick={() => navigate('/dashboard')} className="mt-6 rounded-md bg-primary-600 px-5 py-2 text-sm font-semibold text-white hover:bg-primary-700">
        Back to Dashboard
      </button>
    </div>
  );
}

if (!currentBatch) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

const nextBatch = !isLastBatch ? subjectBatches[currentBatchIdx + 1] : null;
const currentSubjectName = subjectLabel(currentBatch.subject);
const timeoutSubject = timeoutTargetBatch !== null ? subjectBatches[timeoutTargetBatch] : null;
const timeoutSubjectLabel = timeoutSubject ? subjectLabel(timeoutSubject.subject) : 'this subject';

return (
  <SectionedExamLayout
    currentSubjectName={currentSubjectName}
    currentBatchIdx={currentBatchIdx}
    batchCount={subjectBatches.length}
    remainingSeconds={remainingSeconds}
    isLastBatch={isLastBatch}
    nextBatchLabel={nextBatch ? subjectLabel(nextBatch.subject) : null}
    isPaused={isPaused}
    currentQuestion={currentQuestion ?? null}
    currentState={currentState}
    indexInBatch={indexInBatch}
    currentBatchIndices={currentBatch.indices}
    currentIndex={currentIndex}
    states={states}
    onSelectAnswer={setAnswer}
    onToggleFlag={toggleFlag}
    onJump={setCurrent}
    canGoPrevInSubject={canGoPrevInSubject}
    canGoNextInSubject={canGoNextInSubject}
    onPrevInSubject={goPrevInSubject}
    onNextInSubject={goNextInSubject}
    pauseInFlight={pauseInFlight}
    onPause={() => void handlePause()}
    onResume={() => void handleResume()}
    onPauseAndExit={() => void handlePauseAndExit()}
    submitting={submitting}
    submitBlocking={submitBlocking}
    onProceedClick={() => setConfirmProceed(true)}
    onSubmitClick={() => setConfirmSubmit(true)}
    showTimeoutDialog={showTimeoutDialog}
    timeoutTargetBatch={timeoutTargetBatch}
    timeoutSubjectLabel={timeoutSubjectLabel}
    onTimeoutOk={() => {
      setShowTimeoutDialog(false);
      if (isLastBatch) {
        void doSubmit();
      } else {
        moveToNextSubject();
      }
    }}
    confirmProceed={confirmProceed}
    onCancelProceed={() => setConfirmProceed(false)}
    onConfirmProceed={() => {
      setConfirmProceed(false);
      moveToNextSubject();
    }}
    confirmSubmit={confirmSubmit}
    onCancelSubmit={() => setConfirmSubmit(false)}
    onConfirmSubmit={() => void doSubmit()}
    totalQuestions={totalQuestions}
    timeLimit={timeLimit}
    startedAt={startedAt}
  />
);
}
