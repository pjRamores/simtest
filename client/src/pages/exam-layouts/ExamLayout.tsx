import MathText from '@/components/MathText';
import QuestionContentBlocks from '@/components/exam/QuestionContentBlocks';
import Spinner from '@/components/Spinner';
import Seo from '@/components/Seo';
import { isAnswerProvided, QUESTION_TYPE_LABELS, type UserAnswer } from '@simtest/shared';
import type { LoadedQuestion, QuestionState } from '@/stores/examStore';

export interface ExamLayoutProps {
  /** Certification variant hides the subject (it hints the answer) and uses a review-summary submit step. */
  isCertification: boolean;
  /** Focus mode: hide the side question navigator and center the question column. */
  hideNavigator?: boolean;
  /** Compact mode: denser spacing for a high-density layout. */
  compact?: boolean;
  /** Exam title shown (certification only) in place of the subject chip. */
  examTitle: string;
  isOnline: boolean;
  offlineBannerText: string | null;
  currentIndex: number;
  totalQuestions: number;
  curQuestion: LoadedQuestion | null;
  currentAnswer: UserAnswer;
  currentFlagged: boolean;
  minutes: number;
  seconds: number;
  lowTime: boolean;
  criticalTime: boolean;
  isPaused: boolean;
  shouldBlurExamBody: boolean;
  passageOpen: boolean;
  onTogglePassage: () => void;
  onPause: () => void;
  onResume: () => void;
  onPauseAndExit: () => void;
  onSubmitClick: () => void;
  onAnswerChange: (answer: UserAnswer) => void;
  onToggleFlag: () => void;
  onJump: (i: number) => void;
  states: QuestionState[];
  confirmSubmit: boolean;
  submitting: boolean;
  onCancelSubmit: () => void;
  onConfirmSubmit: () => void;
}

/**
 * Shared presentational layout for the single-question exam experience.
 * Per-template layouts configure it (continuous vs certification) via `isCertification`.
 */
export default function ExamLayout({
  isCertification,
  hideNavigator = false,
  compact = false,
  examTitle,
  isOnline,
  offlineBannerText,
  currentIndex,
  totalQuestions,
  curQuestion,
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
  onJump,
  states,
  confirmSubmit,
  submitting,
  onCancelSubmit,
  onConfirmSubmit
}: ExamLayoutProps) {
  // const subjectMeta = useSubjectMeta();
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Seo title="Exam in Progress" description="Active UPCAT practice exam." noindex />
      {/* — Top bar -------------- */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white shadow-sm">
        {!isOnline && <div className="bg-amber-500 px-4 py-1 text-center text-xs font-medium text-white">{offlineBannerText}</div>}
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="whitespace-nowrap text-sm font-semibold text-gray-700">
              Q {currentIndex + 1} <span className="text-gray-400">of {totalQuestions}</span>
            </span>
            {curQuestion &&
              (isCertification ? (
                <span className="hidden truncate rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 sm:inline-block">
                  {examTitle}
                </span>
              ) : (
                <span className="hidden truncate rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 sm:inline-block">
                  <svg
                    className="mr-1 inline-block h-3.5 w-3.5 align-[-2px]"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <path d="M2 2h5l7 7-5 5-7-7V2z" strokeLinejoin="round" />
                    <circle cx="5.5" cy="5.5" r="1" fill="currentColor" stroke="none" />
                  </svg>
                  {curQuestion.subjectArea}
                </span>
              ))}
          </div>

          <div
            className={`rounded-lg px-4 py-1.5 font-mono text-base font-bold tabular-nums ${
              criticalTime ? 'bg-red-100 text-red-700 ring-2 ring-red-400 animate-pulse' : lowTime ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-700'
            }`}
            data-help="ex_timer"
            aria-live="polite"
            aria-label={`Time remaining ${minutes}:${seconds}`}
          >
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </div>

          <div className="flex items-center gap-2">
            {isPaused ? (
              <button type="button" onClick={onResume} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700">
                Resume
              </button>
            ) : (
              <button type="button" onClick={onPause} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                Pause
              </button>
            )}
            <button type="button" onClick={onPauseAndExit} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Pause & Exit
            </button>
            <button
              type="button"
              onClick={onSubmitClick}
              disabled={isPaused}
              data-help="ex_finish_subtest"
              className="rounded-lg bg-primary-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
            >
              {isCertification ? 'Review & submit' : 'Submit'}
            </button>
          </div>
        </div>
      </header>
      {isPaused && (
        <div className="mx-auto mt-4 w-full max-w-7xl px-4">
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">Exam is paused. Timer is stopped until you resume.</div>
        </div>
      )}
      {
        /* Main grid ------------------------------- */
      }
      <div className={`mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 lg:flex-row ${compact ? 'gap-4 py-4' : 'gap-6 py-6'} ${hideNavigator ? 'lg:justify-center' : ''}`}>
        {/* Question column */}
        <div className={`flex-1 ${hideNavigator ? 'lg:max-w-3xl' : ''}`}>
          {curQuestion ? (
            <article
              key={curQuestion._id}
              className={`rounded-xl border border-gray-200 bg-white ${compact ? 'p-4' : 'p-6'} shadow-sm animate-fade-in transition ${shouldBlurExamBody ? 'blur-sm' : ''}`}
            >
              {curQuestion.passage && <PassagePanel title={curQuestion.passage.title} content={curQuestion.passage.content} open={passageOpen} onToggle={onTogglePassage} />}

              <div className="prose max-w-none text-gray-900">
                <QuestionContentBlocks blocks={curQuestion.contentBlocks} />
                <MathText className="text-base leading-relaxed">{curQuestion.questionText}</MathText>
              </div>

              {isCertification && (
                <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {QUESTION_TYPE_LABELS[curQuestion.type] ?? curQuestion.type}
                </span>
              )}
            </article>
          ) : (
            <div className="flex justify-center py-20">
              <Spinner />
            </div>
          )}
        </div>

        {/* Question navigator */}
        {!hideNavigator && (
          <aside className="lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)] lg:w-72 lg:flex-shrink-0">
            <div className={`transition ${shouldBlurExamBody ? 'blur-sm' : ''}`}>
              <QuestionNavigator states={states} currentIndex={currentIndex} onJump={isPaused ? () => undefined : onJump} />
            </div>
          </aside>
        )}
      </div>
      {/* Submit confirmation ------------------------------- */}
      {confirmSubmit && (
        isCertification ? (
          <ReviewSummary
            states={states}
            totalQuestions={totalQuestions}
            submitting={submitting}
            onJump={(i) => {
              onCancelSubmit();
              onJump(i);
            }}
            onCancel={onCancelSubmit}
            onConfirm={onConfirmSubmit}
          />
        ) : (
          <SubmitConfirmModal
            answeredCount={states.filter((s) => isAnswerProvided(s.answer)).length}
            totalQuestions={totalQuestions}
            submitting={submitting}
            onCancel={onCancelSubmit}
            onConfirm={onConfirmSubmit}
          />
        )
      )}
    </div>
  );
}
// — Sub-components

function PassagePanel({ title, content, open, onToggle }: { title: string; content: string; open: boolean; onToggle: () => void }) {
  return (
    <section className="mb-5 rounded-lg border border-amber-200 bg-amber-50/40">
      <button type="button" onClick={onToggle} className="flex w-full items-center justify-between px-4 py-2 text-left text-sm font-semibold text-amber-900" aria-expanded={open}>
        <span className="inline-flex min-w-0 items-center gap-2"><svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 1.5h5L12 4.5V14.5H4V1.5z" strokeLinejoin="round" /><path d="M9 1.5v3h3" strokeLinejoin="round" /></svg><span className="truncate">{title}</span></span>
        <svg className={"transition-transform h-4 w-4 flex-shrink-0" + (open ? " rotate-180" : "")} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="border-t border-amber-200 px-4 py-3 text-sm leading-relaxed text-amber-950">
          <MathText className="text-amber-950">{content}</MathText>
        </div>
      )}
    </section>
  );
}

function QuestionNavigator({ states, currentIndex, onJump }: { states: QuestionState[]; currentIndex: number; onJump: (i: number) => void }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm" data-help="ex_question_grid">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Questions</h3>
        <Legend />
      </div>
      <div className="grid grid-cols-8 gap-1.5 lg:grid-cols-5 max-h-[60vh] overflow-y-auto px-1 py-0.5">
        {states.map((s, i) => {
          const isCurrent = i === currentIndex;
          const cls = s.flagged
            ? 'bg-orange-500 text-white'
            : isAnswerProvided(s.answer)
            ? 'bg-green-500 text-white'
            : s.visited
            ? 'bg-blue-500 text-white'
            : 'bg-gray-200 text-gray-700';
          return (
            <button
              key={i}
              type="button"
              onClick={() => onJump(i)}
              aria-label={`Question ${i + 1}`}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold transition ${cls} ${
                isCurrent ? 'ring-2 ring-primary-600 ring-offset-1' : 'hover:opacity-80'
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Legend() {
  const items: { color: string; label: string }[] = [
    { color: 'bg-gray-200', label: 'Not visited' },
    { color: 'bg-blue-500', label: 'Visited' },
    { color: 'bg-green-500', label: 'Answered' },
    { color: 'bg-orange-500', label: 'Flagged' },
  ];
  return (
    <div className="hidden flex-wrap gap-x-3 gap-y-1 text-[10px] text-gray-500 lg:flex">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1">
          <span className={`inline-block h-2.5 w-2.5 rounded-sm ${it.color}`} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
function SubmitConfirmModal({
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
        <h2 className="text-lg font-semibold text-gray-900">Submit your exam?</h2>
        <p className="mt-2 text-sm text-gray-600">
          You've answered <strong>{answeredCount}</strong> of <strong>{totalQuestions}</strong> questions.
          {unanswered > 0 && (
            <>
              {' '}
              <span className="text-orange-600">{unanswered} unanswered</span> will be marked incorrect.
            </>
          )}
        </p>
        <p className="mt-2 text-sm text-gray-500">This action is final and cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Keep working
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Spinner className="h-4 w-4 text-white" />
                <span className="ml-2">Submitting...</span>
              </>
            ) : (
              'Yes, submit'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
/**
 Full-screen review-summary step for the certification variant. */
function ReviewSummary({
  states,
  totalQuestions,
  submitting,
  onJump,
  onCancel,
  onConfirm,
}: {
  states: QuestionState[];
  totalQuestions: number;
  submitting: boolean;
  onJump: (i: number) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const answeredCount = states.filter((s) => isAnswerProvided(s.answer)).length;
  const flaggedCount = states.filter((s) => s.flagged).length;
  const unanswered = totalQuestions - answeredCount;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="mx-auto my-6 w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl">
        <h2 className="text-lg font-semibold text-gray-900">Review before submitting</h2>
        <p className="mt-1 text-sm text-gray-600">
          <strong>{answeredCount}</strong> answered · <span className="text-orange-600">{unanswered} unanswered</span>
          {flaggedCount > 0 && (
            <>
              {' '}
              · <span className="text-amber-600">{flaggedCount} flagged</span>
            </>
          )}
        </p>

        <div className="mt-4 grid grid-cols-8 gap-1.5 sm:grid-cols-10">
          {states.map((s, i) => {
            const cls = s.flagged
              ? 'bg-orange-500 text-white'
              : isAnswerProvided(s.answer)
              ? 'bg-green-500 text-white'
              : s.visited
                ? 'bg-blue-500 text-white'
                : 'bg-gray-200 text-gray-700';
            return (
              <button
                key={i}
                type="button"
                onClick={() => onJump(i)}
                aria-label={`Go to question ${i + 1}`}
                className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold transition hover:opacity-80 ${cls}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        <div className="mt-4">
          <Legend />
        </div>

        <p className="mt-4 text-sm text-gray-500">
          Submitting is final and cannot be undone.
          {unanswered > 0 && ' Unanswered questions will be marked incorrect.'}
        </p>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={submitting} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Back to exam
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="inline-flex items-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Spinner className="h-4 w-4 text-white" />
                <span className="ml-2">Submitting...</span>
              </>
            ) : (
              'Submit exam'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
export function ExamSkeleton() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="border-b border-gray-200 bg-white px-4 py-3">
        <div className="mx-auto h-8 max-w-7xl animate-pulse rounded bg-gray-100" />
      </div>
      <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 gap-6 px-4 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-3">
          <div className="h-6 w-3/4 animate-pulse rounded bg-gray-200" />
          <div className="h-6 w-2/3 animate-pulse rounded bg-gray-200" />
          <div className="mt-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        </div>
        <div className="h-64 animate-pulse rounded-xl bg-gray-100" />
      </div>
    </div>
  );
}
