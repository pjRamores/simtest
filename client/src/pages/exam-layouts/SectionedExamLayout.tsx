import { isAnswerProvided, type MatchPrompt, type UserAnswer } from '@simtest/shared';
import MathText from '@/components/MathText';
import QuestionContentBlocks from '@/components/exam/QuestionContentBlocks';
import QuestionAnswerInput from '@/components/exam/QuestionAnswerInput';
import Seo from '@/components/Seo';
import AdSlot from '@components/AdSlot';
import Spinner from '@components/Spinner';
import type { LoadedQuestion, QuestionState } from '@stores/examStore';

export interface SectionedExamLayoutProps {
  currentSubjectName: string;
  currentBatchIdx: number;
  batchCount: number;
  remainingSeconds: number;
  isLastBatch: boolean;
  /** Label of the next subject batch (null when on the last batch). */
  nextBatchLabel: string | null;

  isPaused: boolean;
  currentQuestion: LoadedQuestion | null;
  currentState: QuestionState | null;
  indexInBatch: number;
  currentBatchIndices: number[];
  currentIndex: number;
  states: QuestionState[];
  onSelectAnswer: (answer: UserAnswer) => void;
  onToggleFlag: () => void;
  onJump: (i: number) => void;

  canGoPrevInSubject: boolean;
  canGoNextInSubject: boolean;
  onPrevInSubject: () => void;
  onNextInSubject: () => void;

  pauseInFlight: boolean;
  onPause: () => void;
  onResume: () => void;
  onPauseAndExit: () => void;

  submitting: boolean;
  submitBlocking: boolean;
  onProceedClick: () => void;
  onSubmitClick: () => void;

  showTimeoutDialog: boolean;
  timeoutTargetBatch: number | null;
  timeoutSubjectLabel: string;
  onTimeoutOk: () => void;

  confirmProceed: boolean;
  onCancelProceed: () => void;
  onConfirmProceed: () => void;

  confirmSubmit: boolean;
  onCancelSubmit: () => void;
  onConfirmSubmit: () => void;

  totalQuestions: number;
  timeLimit: number;
  startedAt: number | null;
}
/**
 * Presentational layout for the sectioned (per-subject batch) exam template.
 * The container ({@link BatchExamPage}) owns all batch/timer state and handlers.
 */

export default function SectionedExamLayout({
  currentSubjectName,
  currentBatchIdx,
  batchCount,
  remainingSeconds,
  isLastBatch,
  nextBatchLabel,
  isPaused,
  currentQuestion,
  currentState,
  indexInBatch,
  currentBatchIndices,
  currentIndex,
  states,
  onSelectAnswer,
  onToggleFlag,
  onJump,
  canGoPrevInSubject,
  canGoNextInSubject,
  onPrevInSubject,
  onNextInSubject,
  pauseInFlight,
  onPause,
  onResume,
  onPauseAndExit,
  submitting,
  submitBlocking,
  onProceedClick,
  onSubmitClick,
  showTimeoutDialog,
  timeoutTargetBatch,
  timeoutSubjectLabel,
  onTimeoutOk,
  confirmProceed,
  onCancelProceed,
  onConfirmProceed,
  confirmSubmit,
  onCancelSubmit,
  onConfirmSubmit,
  totalQuestions,
  timeLimit,
  startedAt,
}: SectionedExamLayoutProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Seo title={`Mock Exam · ${currentSubjectName}`} noindex />

      {submitBlocking && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-xl bg-white px-5 py-4 shadow-xl">
            <Spinner className="h-5 w-5" />
            <span className="text-sm font-semibold text-slate-800">Submitting exam...</span>
          </div>
        </div>
      )}

      {showTimeoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Time is up</h2>
            <p className="mt-2 text-sm text-slate-600">
              {timeoutTargetBatch !== null ? `The allotted time for ${timeoutSubjectLabel} has ended.` : 'The allotted time for this subject has ended.'}
            </p>
            <button type="button" onClick={onTimeoutOk} className="mt-5 w-full rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700">
              OK
            </button>
          </div>
        </div>
      )}

      {confirmProceed && nextBatchLabel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Proceed to {nextBatchLabel}?</h2>
            <p className="mt-2 text-sm text-slate-600">
              You are about to move on to the next subject. Once you proceed, you <strong>cannot go back</strong> to <strong>{currentSubjectName}</strong>. The timer will reset to the allotted time for {nextBatchLabel}.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={onCancelProceed}
                className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Stay here
              </button>
              <button type="button" onClick={onConfirmProceed} className="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-primary-700">
                Proceed
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Submit exam now?</h2>
            <p className="mt-2 text-sm text-slate-600">You can submit even if some questions or subjects are unfinished.</p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={onCancelSubmit}
                disabled={submitting || submitBlocking}
                className="flex-1 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onConfirmSubmit}
                disabled={submitting || submitBlocking}
                className="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-primary-700">
                {submitting || submitBlocking ? (
                  <span className="inline-flex items-center gap-2">
                    <Spinner className="h-4 w-4 text-white" />
                    Submitting...
                  </span>
                ) : (
                  'Submit'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section>
          <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Subject {currentBatchIdx + 1} of {batchCount}
                </p>
                <h1 className="text-lg font-semibold text-slate-900">{currentSubjectName}</h1>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Time remaining</p>
                <p className={`text-2xl font-bold ${remainingSeconds <= 30 ? 'text-rose-600' : 'text-slate-900'}`}>{formatSeconds(remainingSeconds)}</p>
              </div>
            </div>
          </div>

          <div className={`relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm`}>
            {isPaused && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl backdrop-blur-sm bg-white/60">
                <span className="text-sm font-semibold text-slate-500">Exam paused</span>
              </div>
            )}
            {!currentQuestion || !currentState ? (
              <div className="flex min-h-[300px] items-center justify-center">
                <Spinner />
              </div>
            ) : (
              <QuestionCard
                state={currentState}
                question={currentQuestion}
                questionPosition={indexInBatch + 1}
                questionCount={currentBatchIndices.length}
                onSelectAnswer={onSelectAnswer}
                onToggleFlag={onToggleFlag}
                reviewDisabled={isPaused}
              />
            )}
          </div>
        </section>
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Navigator</h2>
          <p className="mt-1 text-xs text-slate-500">Showing active subject only.</p>

          <div className="mt-4">
            <div className="rounded-lg border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{currentSubjectName}</span>
                <span className="text-[11px] font-medium text-primary-700">Current</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {currentBatchIndices.map((qIdx, positionInBatch) => {
                  const st = states[qIdx];
                  const answered = isAnswerProvided(st?.answer ?? null);
                  const visited = Boolean(st?.visited);
                  const flagged = Boolean(st?.flagged);
                  const active = qIdx === currentIndex;
                  const colorClass = active
                    ? 'bg-primary-600 text-white'
                    : answered
                    ? 'bg-emerald-100 text-emerald-700'
                    : visited
                    ? 'bg-sky-100 text-sky-700'
                    : 'bg-slate-100 text-slate-400';
                  return (
                    <button
                      key={qIdx}
                      type="button"
                      disabled={isPaused}
                      onClick={() => onJump(qIdx)}
                      className={`relative h-8 rounded-md text-xs font-semibold ${colorClass} disabled:cursor-not-allowed disabled:opacity-60`}
                      title={flagged ? `Question ${positionInBatch + 1} - marked for review` : `Question ${positionInBatch + 1}`}
                    >
                      {positionInBatch + 1}
                      {flagged && (
                        <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="white" className="h-2.5 w-2.5">
                            <path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185v21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0z" />
                          </svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onPrevInSubject}
                  disabled={!canGoPrevInSubject || isPaused}
                  className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed
      disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={onNextInSubject}
                  disabled={!canGoNextInSubject || isPaused}
                  className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed
      disabled:opacity-50"
                >
                  Next
                </button>
              </div>

              {!isPaused ? (
                <button
                  type="button"
                  onClick={onPause}
                  disabled={pauseInFlight}
                  className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed
      disabled:opacity-50"
                >
                  Pause
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResume}
                  disabled={pauseInFlight}
                  className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed
      disabled:opacity-50"
                >
                  Resume
                </button>
              )}

              <button
                type="button"
                onClick={onPauseAndExit}
                disabled={pauseInFlight}
                className="w-full rounded-md bg-slate-700 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Exit
              </button>

              {!isLastBatch && (
                <button
                  type="button"
                  onClick={onProceedClick}
                  disabled={isPaused}
                  className="w-full rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Proceed to {nextBatchLabel ?? currentSubjectName}
                </button>
              )}
              <button
                type="button"
                onClick={onSubmitClick}
                disabled={submitting || submitBlocking || isPaused}
                className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting || submitBlocking ? 'Submitting...' : 'Submit Now'}
              </button>
            </div>

            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
              <p>Total questions: {totalQuestions}</p>
              <p>Overall exam time: {Math.max(0, Math.round(timeLimit))} min</p>
              <p>Started: {startedAt ? 'Yes' : 'No'}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function QuestionCard({
  state,
  question,
  questionPosition,
  questionCount,
  onSelectAnswer,
  onToggleFlag,
  reviewDisabled,
}: {
  state: QuestionState;
  question: LoadedQuestion;
  questionPosition: number;
  questionCount: number;
  onSelectAnswer: (answer: UserAnswer) => void;
  onToggleFlag: () => void;
  reviewDisabled: boolean;
}) {
  const choices = question.choices ?? [];
  return (
    <div>
      <div className="mb-2 flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Question {questionPosition} of {questionCount}
        </p>
        <button
          type="button"
          onClick={onToggleFlag}
          disabled={reviewDisabled}
          title={state.flagged ? 'Marked for review' : 'Mark for review'}
          className={`ml-2 shrink-0 rounded p-1 transition disabled:cursor-not-allowed disabled:opacity-50 ${
            state.flagged ? 'text-amber-500 hover:text-amber-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {state.flagged ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0z"
              />
            </svg>
          )}
        </button>
      </div>
      <div className="mb-4 whitespace-pre-wrap text-base font-medium text-slate-900">
        <QuestionContentBlocks blocks={question.contentBlocks} />
        <MathText>{question.questionText}</MathText>
      </div>

      {question.passage ? (
        <details className="mb-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">Passage: {question.passage.title}</summary>
          <div className="mt-2 text-slate-700">
            <MathText className="text-slate-700">{question.passage.content}</MathText>
          </div>
        </details>
      ) : null}

      <QuestionAnswerInput
        type={question.type}
        choices={choices}
        matchPrompts={question.matchPrompts}
        value={state.answer}
        onChange={onSelectAnswer}
        disabled={reviewDisabled}
      />
    </div>
  );
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
