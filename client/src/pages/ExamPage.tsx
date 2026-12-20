import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { type AnswerLetter, useExamStore } from '@/stores/examStore';
import { useToastStore } from '@/stores/toastStore';
import { useOptionalExam } from '@/contexts/ExamContext';
import { useResolvedExamTemplateId } from '@/stores/publicSettingsStore';
import { getResilienceState, subscribeResilience } from '@/lib/resilience';
import { ExamSkeleton } from './exam-layouts/ExamLayout';
import { getExamLayout } from './exam-layouts/registry';

const ANSWER_KEYS: AnswerLetter[] = ['A', 'B', 'C', 'D'];

export function formatOfflineBannerText(isOnline: boolean, pendingSyncCount: number): string | null {
    if (isOnline) return null;
    return `You are offline — answers are saved locally${pendingSyncCount > 0 ? ` (${pendingSyncCount} pending)` : ''}`;
}

export function derivePendingSyncCount(isOnline: boolean, dirtyCount: number, currentPending: number): number {
    return isOnline ? currentPending : dirtyCount;
}

export function computeRemainingSeconds(timeLimitMinutes: number, timerExtensionMs: number, elapsedSeconds: number): number {
    return Math.max(0, timeLimitMinutes * 60 + Math.round(timerExtensionMs / 1000) - elapsedSeconds);
}
export default function ExamPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const exam = useOptionalExam();
  const templateId = useResolvedExamTemplateId(exam?.slug, exam?.category);
// Certification headers hide the domain (it hints the answer) and show the exam title.
const examTitle = (exam?.name ?? 'Exam').replace(/\s*Simulator$/i, '').trim();
const {
  init,
  reset,
  totalQuestions,
  timeLimit,
  startedAt,
  states,
  currentIndex,
  setCurrent,
  selectAnswer,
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
  pauseSession,
  resumeSession,
} = useExamStore();

const [confirmSubmit, setConfirmSubmit] = useState(false);
const [passageOpen, setPassageOpen] = useState(true);
const submitInFlight = useRef(false);
const pauseInFlight = useRef(false);
const [pausingVisual, setPausingVisual] = useState(false);
const warnedThirtySecondsRef = useRef(false);
const [isOnline, setIsOnline] = useState(() => getResilienceState().online);
const shouldAutoResume = useMemo(() => new URLSearchParams(location.search).get('resume') === '1', [location.search]);

// — Initialise on mount ----------------------------------
useEffect(() => {
  if (!sessionId) return;
  void init(sessionId);
  return () => {
    // Don't reset on unmount – user may navigate to results next.
  };
}, [sessionId, init]);

// — Per-second tick ----------------------------------
const elapsed = useElapsed(startedAt, isPaused);
const remaining = computeRemainingSeconds(timeLimit, timerExtensionMs, elapsed);

useEffect(() => {
  if (!startedAt || isPaused) return;
  const id = window.setInterval(() => tick(1), 1000);
  return () => window.clearInterval(id);
}, [startedAt, isPaused, tick]);

// — Offline/online lifecycle ----------------------------------
useEffect(() => {
  return subscribeResilience((state: { online: boolean }) => {
    setIsOnline(state.online);
  });
}, []);

// — Time-up auto-submit ----------------------------------
const doSubmit = useCallback(async () => {
  if (submitInFlight.current) return;
  submitInFlight.current = true;
  try {
    await submit();
    reset();
    navigate(`/results/${sessionId}`, { replace: true });
  } catch {
    submitInFlight.current = false;
    addToast('error', 'Submission failed. Please try again.');
  }
}, [submit, addToast, reset, navigate, sessionId]);

useEffect(() => {
  if (!startedAt || timeLimit === 0 || isPaused) return;
  if (remaining === 0 && !submitInFlight.current) {
    void doSubmit();
  }
}, [remaining, startedAt, timeLimit, isPaused, addToast, doSubmit]);

useEffect(() => {
  if (remaining > 30) {
    warnedThirtySecondsRef.current = false;
    return;
  }
  if (remaining > 0 && !warnedThirtySecondsRef.current) {
    warnedThirtySecondsRef.current = true;
    addToast('warning', 'Only 30 seconds left!');
  }
}, [remaining, addToast]);
const handlePause = useCallback(async () => {
  if (pauseInFlight.current) return false;
  pauseInFlight.current = true;
  setPausingVisual(true);
  try {
    await pauseSession();
    return true;
  } catch {
    addToast('error', 'Could not pause exam. Please try again.');
    return false;
  } finally {
    setPausingVisual(false);
    pauseInFlight.current = false;
  }
}, [pauseSession, addToast]);

const handleResume = useCallback(async () => {
  if (pauseInFlight.current) return;
  pauseInFlight.current = true;
  try {
    await resumeSession();
  } catch {
    addToast('error', 'Could not resume exam. Please try again.');
  } finally {
    pauseInFlight.current = false;
  }
}, [resumeSession, addToast]);

const handlePauseAndExit = useCallback(async () => {
  if (!isPaused) {
    const ok = await handlePause();
    if (!ok) return;
  }
  navigate('/dashboard');
}, [isPaused, handlePause, navigate]);

useEffect(() => {
  if (!shouldAutoResume || !isPaused || pauseInFlight.current) return;
  void handleResume();
}, [shouldAutoResume, isPaused, handleResume]);

// — beforeunload warning ---------------------------------------------
useEffect(() => {
  const handler = (e: BeforeUnloadEvent) => {
    if (submitInFlight.current || isPaused) return;
    e.preventDefault();
    e.returnValue = '';
  };
  window.addEventListener('beforeunload', handler);
  return () => window.removeEventListener('beforeunload', handler);
}, [isPaused]);

// — Keyboard shortcuts ---------------------------------------------
useEffect(() => {
  const handler = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (isPaused) return;

    if (e.key === 'ArrowRight') {
      if (currentIndex < totalQuestions - 1) setCurrent(currentIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      if (currentIndex > 0) setCurrent(currentIndex - 1);
    } else if (['1', '2', '3', '4'].includes(e.key)) {
      // Number keys only pick an option for single-answer questions;
      // they must not clobber multi-response/ordering/matching answers.
      const store = useExamStore.getState();
      const st = store.states[store.currentIndex];
      const q = st?.questionId ? store.loaded[st.questionId] : null;
      if (q && (q.type === 'multiple_choice' || q.type === 'passage_based')) {
        const k = ANSWER_KEYS[Number(e.key) - 1];
        if (k) selectAnswer(k);
      }
    }
  };
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}, [currentIndex, totalQuestions, setCurrent, selectAnswer, isPaused]);

// — Derived -----------------------------------------------------------
const cur = states[currentIndex];
const curQuestion = cur?.questionId ? loaded[cur.questionId] : null;
const minutes = Math.floor(remaining / 60);
const seconds = remaining % 60;
const lowTime = remaining <= 5 * 60;
const criticalTime = remaining <= 30;
const offlineBannerText = formatOfflineBannerText(isOnline, derivePendingSyncCount(isOnline, states.filter((s) => s.dirty).length, 0));
const shouldBlurExamBody = isPaused || pausingVisual;

if (loading || !startedAt) {
  return <ExamSkeleton />;
}

if (error) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-amber-600">{error}</p>
      <button onClick={() => navigate('/dashboard')} className="btn-secondary mt-4">
        Back to Dashboard
      </button>
    </div>
  );
}
const Layout = getExamLayout(templateId);

return (
  < Layout
    examTitle={examTitle}
    isOnline={isOnline}
    offlineBannerText={offlineBannerText}
    currentIndex={currentIndex}
    totalQuestions={totalQuestions}
    curQuestion={curQuestion ?? null}
    currentAnswer={cur?.answer ?? null}
    currentFlagged={cur?.flagged ?? false}
    minutes={minutes}
    seconds={seconds}
    lowTime={lowTime}
    criticalTime={criticalTime}
    isPaused={isPaused}
    shouldBlurExamBody={shouldBlurExamBody}
    passageOpen={passageOpen}
    onTogglePassage={() => setPassageOpen((v) => !v)}
    onPause={() => void handlePause()}
    onResume={() => void handleResume()}
    onPauseAndExit={() => void handlePauseAndExit()}
    onSubmitClick={() => setConfirmSubmit(true)}
    onAnswerChange={setAnswer}
    onToggleFlag={toggleFlag}
    onJump={setCurrent}
    states={states}
    confirmSubmit={confirmSubmit}
    submitting={submitting}
    onCancelSubmit={() => setConfirmSubmit(false)}
    onConfirmSubmit={() => {
      void doSubmit();
    }}
  />
);
}
// — Hook: ticking elapsed seconds _________

function useElapsed(startAt: number | null, isPaused: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startAt || isPaused) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startAt, isPaused]);
  return useMemo(() => {
    if (!startAt) return 0;
    return Math.floor((now - startAt) / 1000);
  }, [now, startAt]);
}
