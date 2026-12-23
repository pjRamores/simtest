import { useMemo, useState } from 'react';
import { isAnswerProvided, type MatchPrompt, QUESTION_TYPE_LABELS } from '@simtest/shared';
import MathText from '@/components/MathText';
import QuestionContentBlocks from '@/components/exam/QuestionContentBlocks';
import Spinner from '@/components/Spinner';
import Seo from '@/components/Seo';
import InteractiveQuestionInput from '@/components/exam/InteractiveQuestionInput';
import type { ExamLayoutProps } from './ExamLayout';

type Props = Omit<ExamLayoutProps, 'isCertification'>;

/** Which subset the sequential review navigation is currently stepping through. */
type ReviewFilter = 'all' | 'incomplete' | 'marked';

/**
 * Pearson VUE-style certification layout: one question per screen with only
 * Previous/Next navigation (no question grid). A Review button on the last
 * question opens a summary of unanswered and marked questions, from which the
 * candidate can step through a subset sequentially or jump directly to an item.
 */
export default function CertificationLinearExamLayout({
  examTitle,
  isOnline,
  offlineBannerText,
  currentIndex,
  totalQuestions,
  curQuestion,
  currentAnswer,
  currentFlagged,
  minutes,
  seconds,
  lowTime,
  criticalTime,
  isPaused,
  shouldBlurExamBody,
  passageOpen,
  onTogglePassage,
  onPause,
  onResume,
  onPauseAndExit,
  onSubmitClick,
  onAnswerChange,
  onToggleFlag,
  onJump,
  states,
  confirmSubmit,
  submitting,
  onCancelSubmit,
  onConfirmSubmit,
}: Props) {
  const [view, setView] = useState<'question' | 'review'>('question');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter | null>(null);
  const [reviewUnlocked, setReviewUnlocked] = useState(false);
  const unansweredIndices = useMemo(() => states.flatMap((s, i) => (isAnswerProvided(s.answer) ? [] : [i])), [states]);
  const markedIndices = useMemo(() => states.flatMap((s, i) => (s.flagged ? [i] : [])), [states]);
  const answeredCount = totalQuestions - unansweredIndices.length;

  const navList = useMemo(() => {
    if (reviewFilter === 'incomplete') return unansweredIndices;
    if (reviewFilter === 'marked') return markedIndices;
    return states.map((_, i) => i);
  }, [reviewFilter, unansweredIndices, markedIndices, states]);

  const nextInSubset = reviewFilter ? navList.find((i) => i > currentIndex) : undefined;
  const prevInSubset = reviewFilter ? [...navList].reverse().find((i) => i < currentIndex) : undefined;

  const openReview = () => {
    setReviewFilter(null);
    setReviewUnlocked(true);
    setView('review');
  };

  const startSequentialReview = (filter: ReviewFilter) => {
    const list = filter === 'incomplete' ? unansweredIndices : filter === 'marked' ? markedIndices : states.map((_, i) => i);
    const first = list[0];
    if (first === undefined) return;
    setReviewFilter(filter);
    setReviewUnlocked(true);
    onJump(first);
    setView('question');
  };

  const jumpToItem = (index: number) => {
    setReviewFilter(null);
    onJump(index);
    setView('question');
  };

  const goPrev = () => {
    if (reviewFilter) {
      if (prevInSubset !== undefined) onJump(prevInSubset);
      return;
    }
    if (currentIndex > 0) onJump(currentIndex - 1);
  };

  const goNext = () => {
    if (reviewFilter) {
      if (nextInSubset !== undefined) onJump(nextInSubset);
      else setView('review');
      return;
    }
    if (currentIndex < totalQuestions - 1) onJump(currentIndex + 1);
  };

  const isLast = currentIndex === totalQuestions - 1;
  const AnswerInput = InteractiveQuestionInput;
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Seo title="Exam in Progress" description="Active certification practice exam." noindex />

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-sm">
        {!isOnline && (
          <div className="bg-amber-500 px-4 py-1 text-center text-xs font-medium text-white">{offlineBannerText}</div>
        )}
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate text-sm font-semibold text-slate-700">{examTitle}</span>
            {view === 'question' && (
              <span className="whitespace-nowrap text-xs text-slate-500">
                Q {currentIndex + 1} <span className="text-slate-400">of {totalQuestions}</span>
              </span>
            )}
          </div>

          <div
            className={`rounded-lg px-4 py-1.5 font-mono text-base font-bold tabular-nums ${
              criticalTime ? 'bg-red-100 text-red-700 ring-2 ring-red-400 animate-pulse' : lowTime ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
            }`}
            data-help="ex_timer"
            aria-live="polite"
            aria-label={`Time remaining ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`}
          >
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </div>

          <div className="flex items-center gap-2">
            {reviewUnlocked && view === 'question' && (
              <button type="button" onClick={openReview} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Review
              </button>
            )}
            {isPaused ? (
              <button type="button" onClick={onResume} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Resume
              </button>
            ) : (
              <button type="button" onClick={onPause} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Pause
              </button>
            )}
            <button
              type="button"
              onClick={onPauseAndExit}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Pause & Exit
            </button>
          </div>
        </div>
      </header>

      {isPaused && (
        <div className="mx-auto mt-4 w-full max-w-5xl px-4">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">Exam is paused. Timer is stopped until you resume.</div>
        </div>
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        {view === 'review' ? (
          <ReviewScreen
            answeredCount={answeredCount}
            totalQuestions={totalQuestions}
            unansweredIndices={unansweredIndices}
            markedIndices={markedIndices}
            onStartSequential={startSequentialReview}
            onJumpToItem={jumpToItem}
            onReturnToExam={() => setView('question')}
            onEndExam={onSubmitClick}
          />
        ) : (
          <>
            {reviewFilter && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-900">
                <span>
                  Reviewing {reviewFilter === 'incomplete' ? 'incomplete' : reviewFilter === 'marked' ? 'marked' : 'all'} questions
                  {reviewFilter === 'incomplete' && (' - ' + unansweredIndices.length + ' left')}
                  {reviewFilter === 'marked' && (' - ' + markedIndices.length + ' marked')}
                </span>
                <button
                  type="button"
                  onClick={() => setView('review')}
                  className="rounded-md border border-sky-300 bg-white px-3 py-1 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                >
                  Back to review
                </button>
              </div>
            )}
            {curQuestion ? (
              <article key={curQuestion._id} className={`rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition ${shouldBlurExamBody ? 'blur-sm' : ''}`}>
                {curQuestion.passage && <PassagePanel title={curQuestion.passage.title} content={curQuestion.passage.content} open={passageOpen} onToggle={onTogglePassage} />}

                <div className="prose max-w-none text-slate-900">
                  <QuestionContentBlocks blocks={curQuestion.contentBlocks} />
                  <MathText className="text-base leading-relaxed">{curQuestion.questionText}</MathText>
                </div>

                <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {QUESTION_TYPE_LABELS[curQuestion.type] ?? curQuestion.type}
                </span>

                <div className="mt-4">
                  <AnswerInput
                    type={curQuestion.type}
                    choices={curQuestion.choices}
                    matchPrompts={(curQuestion as unknown as { matchPrompts?: MatchPrompt[] }).matchPrompts}
                    value={currentAnswer}
                    onChange={onAnswerChange}
                    disabled={isPaused}
                  />
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={onToggleFlag}
                    disabled={isPaused}
                    data-help="ex_flag"
                    className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                      currentFlagged ? 'border-orange-400 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    } ${isPaused ? 'opacity-60' : ''}`}
                    aria-pressed={currentFlagged}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" fill={currentFlagged ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-4 w-4">
                        <path d="M5 21V4" strokeLinecap="round" />
                        <path d="M5 4h12l-3 4 3 4H5" strokeLinejoin="round" />
                      </svg>
                      {currentFlagged ? 'Marked for review' : 'Mark for review'}
                    </span>
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={isPaused}
                      className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                    >
                      Previous
                    </button>

                    {!reviewFilter && isLast ? (
                      <button
                        type="button"
                        onClick={openReview}
                        disabled={isPaused}
                        className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        Review
                      </button>
                    ) : reviewFilter && nextInSubset === undefined ? (
                      <button
                        type="button"
                        onClick={() => setView('review')}
                        disabled={isPaused}
                        className="rounded-lg bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
                      >
                        Back to review
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={goNext}
                        disabled={isPaused}
                        className="rounded-lg bg-primary-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-40"
                      >
                        Next →
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ) : (
              <div className="flex justify-center py-20">
                <Spinner />
              </div>
            )}
          </>
        )}
      </main>

      {confirmSubmit && (
        <FinalSubmitModal answeredCount={answeredCount} totalQuestions={totalQuestions} submitting={submitting} onCancel={onCancelSubmit} onConfirm={onConfirmSubmit} />
      )}
    </div>
  );
}

function ReviewScreen({
  answeredCount,
  totalQuestions,
  unansweredIndices,
  markedIndices,
  onStartSequential,
  onJumpToItem,
  onReturnToExam,
  onEndExam,
}: {
  answeredCount: number;
  totalQuestions: number;
  unansweredIndices: number[];
  markedIndices: number[];
  onStartSequential: (filter: ReviewFilter) => void;
  onJumpToItem: (index: number) => void;
  onReturnToExam: () => void;
  onEndExam: () => void;
}) {
  const unanswered = unansweredIndices.length;
  const marked = markedIndices.length;
  const allIndices = Array.from({ length: totalQuestions }, (_, i) => i);
  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-slate-900">Review your answers</h1>
      <p className="mt-1 text-sm text-slate-600">Step through unanswered or marked questions, or jump straight to any item before ending the exam.</p>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <SummaryTile label="Answered" value={answeredCount} tone="emerald" />
        <SummaryTile label="Unanswered" value={unanswered} tone="amber" />
        <SummaryTile label="Marked" value={marked} tone="orange" />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <ReviewColumn
          label="Review all"
          count={totalQuestions}
          indices={allIndices}
          tone="slate"
          emptyText="No questions to review."
          onStart={() => onStartSequential('all')}
          onJumpToItem={onJumpToItem}
        />
        <ReviewColumn
          label="Review incomplete"
          count={unanswered}
          indices={unansweredIndices}
          tone="amber"
          emptyText="Every question has an answer."
          onStart={() => onStartSequential('incomplete')}
          onJumpToItem={onJumpToItem}
        />
        <ReviewColumn
          label="Review marked"
          count={marked}
          indices={markedIndices}
          tone="orange"
          emptyText="No questions are marked for review."
          onStart={() => onStartSequential('marked')}
          onJumpToItem={onJumpToItem}
        />
      </div>

      <div className="mt-8 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
        <button type="button" onClick={onReturnToExam} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Return to exam
        </button>
        <button type="button" onClick={onEndExam} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700">
          End exam
        </button>
      </div>
    </div>
  );
}

function ReviewColumn({
  label,
  count,
  indices,
  tone,
  emptyText,
  onStart,
  onJumpToItem,
}: {
  label: string;
  count: number;
  indices: number[];
  tone: 'slate' | 'amber' | 'orange';
  emptyText: string;
  onStart: () => void;
  onJumpToItem: (index: number) => void;
}) {
  const headClass = {
    slate: 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
    amber: 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100',
    orange: 'border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100',
  }[tone];
  const itemClass = {
    slate: 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
    amber: 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100',
    orange: 'border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100',
  }[tone];
  return (
    <div className="flex flex-col">
      <button type="button" onClick={onStart} disabled={count === 0} className={`rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-40 ${headClass}`}>
        {label} ({count})
      </button>
      {indices.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">{emptyText}</p>
      ) : (
        <div className="mt-2 flex max-h-72 flex-col gap-1.5 overflow-y-auto pr-1">
          {indices.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => onJumpToItem(i)}
              aria-label={`Go to question ${i + 1}`}
              className={`w-full rounded-md border px-3 py-1.5 text-center text-xs font-semibold transition ${itemClass}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryTile({ label, value, tone }: { label: string; value: number; tone: 'emerald' | 'amber' | 'orange' }) {
  const toneClass = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    amber: 'border-amber-200 bg-amber-50 text-amber-700',
    orange: 'border-orange-200 bg-orange-50 text-orange-700',
  }[tone];
  return (
    <div className={`rounded-lg border p-3 text-center ${toneClass}`}>
      <p className="text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
    </div>
  );
}

function PassagePanel({ title, content, open, onToggle }: { title: string; content: string; open: boolean; onToggle: () => void }) {
  return (
    <section className="mb-5 rounded-lg border border-amber-200 bg-amber-50/40">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-4 py-2 text-left text-sm font-semibold text-amber-900" aria-expanded={open}>
        <span className="font-semibold text-amber-900">{title}</span>
        <span className={`transition-transform ${open ? 'rotate-180' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-4 w-4">
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open && (
        <div className="border-t border-amber-200 px-4 py-3 text-sm leading-relaxed text-amber-950">
          <MathText className="text-amber-950">{content}</MathText>
        </div>
      )}
    </section>
  );
}

function FinalSubmitModal({
  answeredCount,
  totalQuestions,
  submitting,
  onCancel,
  onConfirm,
}: {
  answeredCount: number;
  totalQuestions: number;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const unanswered = totalQuestions - answeredCount;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-semibold text-slate-900">End the exam?</h2>
        <p className="mt-2 text-sm text-slate-600">
          You've answered <strong>{answeredCount}</strong> of <strong>{totalQuestions}</strong> questions.
          {unanswered > 0 && (
            <>
              {' '}
              <span className="text-orange-600">{unanswered} unanswered</span> will be marked incorrect.
            </>
          )}
        </p>
        <p className="mt-2 text-sm text-slate-500">This action is final and cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Keep reviewing
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {submitting ? (
              <span className="inline-flex items-center">
                <Spinner className="h-4 w-4 text-white" />
                <span className="ml-2">Submitting...</span>
              </span>
            ) : (
              'End exam'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
