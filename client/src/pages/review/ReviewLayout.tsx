import type { Dispatch, SetStateAction } from 'react';
import { Link } from 'react-router-dom';
import AdSlot from '@/components/AdSlot';
import MathText from '@/components/MathText';
import AnswerReview from '@/components/exam/AnswerReview';
import QuestionContentBlocks from '@/components/exam/QuestionContentBlocks';
import Seo from '@/components/Seo';
import { DIFFICULTY_LABELS, type Difficulty, isAnswerProvided, type MatchPrompt, type RichContentBlock, type SubjectArea, type UserAnswer } from '@simtest/shared';
import { useSubjectMeta } from '@/hooks/useSubjectMeta';
import SubjectIcon from '@/components/SubjectIcon';

export interface ReviewQ {
    _id: string;
    subjectArea: SubjectArea;
    difficulty: Difficulty;
    type: string;
    questionText: string;
    choices: { label: string; text: string }[];
    matchPrompts?: MatchPrompt[] | null;
    correctAnswer: string | null;
    correctAnswers?: string[] | null;
    correctOrder?: string[] | null;
    correctMatches?: Record<string, string> | null;
    rationale: string;
    userAnswer: UserAnswer;
    isCorrect: boolean;
    isFlagged?: boolean;
    isReported?: boolean;
    orderIndex: number;
    contentBlocks?: RichContentBlock[];
    passage?: { title: string; content: string } | null;
}

export type StatusFilter = 'all' | 'correct' | 'incorrect' | 'unanswered';

export interface ReviewLayoutProps {
    sessionId?: string;
    summary: { correct: number; incorrect: number; unanswered: number };
    filtered: ReviewQ[];
    activeQuestion: ReviewQ | null;
    activeIndex: number;
    setActiveIndex: Dispatch<SetStateAction<number>>;
    statusFilter: StatusFilter;
    setStatusFilter: Dispatch<SetStateAction<StatusFilter>>;
    availableSubjects: SubjectArea[];
    jumpSubject: SubjectArea | null;
    setJumpSubject: Dispatch<SetStateAction<SubjectArea | null>>;
    subjectNumberById: Map<string, number>;
    flaggedQuestionIds: Set<string>;
    reportedQuestionIds: Set<string>;
    onReport: (id: string) => void;
    showExplanation: boolean;
    setShowExplanation: Dispatch<SetStateAction<boolean>>;
    showPassage: boolean;
    setShowPassage: Dispatch<SetStateAction<boolean>>;
    /** Whether to render the per-subject filter (hidden for certification). */
    showSubjectFilter: boolean;
}

function statusMeta(q: ReviewQ) {
    if (!isAnswerProvided(q.userAnswer)) {
        return { label: 'unanswered', chip: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' };
    }

    if (q.isCorrect) {
        return { label: 'correct', chip: 'bg-green-100 text-green-700', dot: 'bg-green-500' };
    }

    return { label: 'incorrect', chip: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' };
}
/**
 * Shared presentational layout for the review page. Per-template layouts configure it
 * (e.g. certification hides the subject filter) via props.
 */
export default function ReviewLayout({
  sessionId,
  summary,
  filtered,
  activeQuestion,
  activeIndex,
  setActiveIndex,
  statusFilter,
  setStatusFilter,
  availableSubjects,
  jumpSubject,
  setJumpSubject,
  subjectNumberById,
  flaggedQuestionIds,
  reportedQuestionIds,
  onReport,
  showExplanation,
  setShowExplanation,
  showPassage,
  setShowPassage,
  showSubjectFilter,
}: ReviewLayoutProps) {
  const subjectMeta = useSubjectMeta();
return (
  <div className="mx-auto max-w-7xl px-4 py-10">
<Seo title="Review Answers" description="Review your practice exam answers and rationales." noindex />
<div className="flex flex-wrap items-center justify-between gap-4">
  <div>
    <h1 className="text-2xl font-bold text-gray-900">Review Answers</h1>
    <p className="mt-1 text-sm text-gray-500">
      {summary.correct} correct • {summary.incorrect} incorrect • {summary.unanswered} unanswered
    </p>
    <p className="mt-1 text-xs text-gray-500"> Marked in exam = your personal follow-up marker • Report a content issue = sends feedback to admins for review</p>
  </div>
  <Link to={ `/results/${sessionId}`} className="text-sm font-medium text-primary-600 hover:underline">
    ← Back to Results
  </Link>
</div>
{/* -- Two-column layout: question card + right nav panel ---- */}
<div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
{/* ─ Focused question card ─────────── */}
<div className="min-w-0 flex-1">
  {!activeQuestion && <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-sm text-gray-400">No questions match the current filters.</p>}
  {activeQuestion && (
    <QuestionCard
      key={activeQuestion._id}
      q={activeQuestion}
      displayNumber={(subjectNumberById.get(activeQuestion._id)) ?? (activeQuestion.orderIndex + 1)}
      isFlagged={flaggedQuestionIds.has(activeQuestion._id)}
      isReported={reportedQuestionIds.has(activeQuestion._id)}
      onReport={() => onReport(activeQuestion._id)}
      showExplanation={showExplanation}
      onToggleExplanation={() => setShowExplanation((v) => !v)}
      showPassage={showPassage}
      onTogglePassage={() => setShowPassage((v) => !v)}
    />
  )}
</div>
{/*  Right: Navigation panel -------------- */}
<aside className="w-full shrink-0 lg:w-64">
  <div className="sticky top-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
{/* Subject selector */}
{showSubjectFilter && (
  <div>
    <label htmlFor="review-subject-filter" className="mb-1 block text-xs font-medium text-gray-500">Subject</label>
    <select
      id="review-subject-filter"
      className="w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm"
      value={jumpSubject ?? ''}
      onChange={(e) => setJumpSubject(e.target.value as SubjectArea)}
      disabled={availableSubjects.length === 0}
    >
      {availableSubjects.map((s) => (
        <option key={s} value={s}>
          {subjectMeta(s).label}
        </option>
      ))}
    </select>
  </div>
)};

{/* Status filter */}
<div>
  <p className="mb-1 text-xs font-medium text-gray-500">Status</p>
  <div className="flex flex-wrap gap-1">
    {(['all', 'correct', 'incorrect', 'unanswered'] as StatusFilter[]).map((s) => {
      const active = statusFilter === s;
      const label = s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1);
      const activeColor =
        s === 'correct'
          ? 'bg-green-600 text-white border-green-600'
          : s === 'incorrect'
            ? 'bg-amber-500 text-white border-amber-500'
            : s === 'unanswered'
              ? 'bg-gray-500 text-white border-gray-500'
              : 'bg-primary-600 text-white border-primary-600';
      return (
        <button
          key={s}
          type="button"
          onClick={() => setStatusFilter(s)}
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${active ? activeColor : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}
        >
          {label}
        </button>
      );
    })}
  </div>
</div>

{/* Prev / Next + counter */}
<div className="flex items-center gap-2 border-t border-gray-100 pt-3">
  <button
    type="button"
    disabled={filtered.length === 0 || activeIndex === 0}
    onClick={() => setActiveIndex((idx) => Math.max(0, idx - 1))}
    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-40"
  >
    ←
  </button>
  <button
    type="button"
    disabled={filtered.length === 0 || activeIndex >= filtered.length - 1}
    onClick={() => setActiveIndex((idx) => Math.min(filtered.length - 1, idx + 1))}
    className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm disabled:opacity-40"
  >
    →
  </button>
  <span className="text-xs text-gray-500">{filtered.length === 0 ? 'No items' : `${activeIndex + 1} / ${filtered.length}`}</span>
</div>

{/* Summary pills */}
<div className="border-t border-gray-100 pt-3">
  <p className="mb-2 text-xs font-medium text-gray-500">Questions{filtered.length > 0 ? ` ${filtered.length}` : ''}</p>
  {filtered.length === 0 ? (
    <p className="text-xs text-gray-400">No questions match.</p>
  ) : (
    <div className="flex flex-wrap gap-1.5">
      {filtered.map((q, idx) => {
        const meta = statusMeta(q);
        const isActive = idx === activeIndex;
        const flagged = flaggedQuestionIds.has(q._id);
        const reported = reportedQuestionIds.has(q._id);
        return (
          <button
            key={q._id}
            type="button"
            onClick={() => setActiveIndex(idx)}
            title={`Item ${idx + 1} • ${meta.label}${flagged ? ' • marked' : ''}${reported ? ' • reported' : ''}`}
            className={`relative inline-flex h-7 min-w-[2rem] items-center justify-center rounded px-1 text-xs font-semibold transition ${isActive ? 'ring-2 ring-primary-500 ring-offset-1 ' + meta.chip : meta.chip + ' opacity-80 hover:opacity-100'}`}
          >
            {idx + 1}
            {flagged && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-1 ring-white" aria-hidden />}
            {reported && <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-red-500 ring-1 ring-white" aria-hidden />}
          </button>
        );
      })}
    </div>
  )}
</div>
{/* Legend */}
<div className="border-t border-gray-100 pt-3">
  <p className="mb-2 text-xs font-medium text-gray-500">Legend</p>
  <div className="space-y-1.5">
    {
      [
        { chip: 'bg-green-100 text-green-700', label: 'Correct' },
        { chip: 'bg-amber-100 text-amber-700', label: 'Incorrect' },
        { chip: 'bg-gray-100 text-gray-600', label: 'Unanswered' },
      ].map(({ chip, label }) => (
        <div key={label} className="flex items-center gap-2">
          <span className={`inline-flex h-5 w-7 items-center justify-center rounded ${chip}`} />
          <span className="text-xs text-gray-600">{label}</span>
        </div>
      ))}
    <div className="flex items-center gap-2">
      <span className="relative inline-flex h-5 w-7 items-center justify-center rounded bg-gray-100">
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-1 ring-white" aria-hidden />
        </span>
        <span className="text-xs text-gray-600">Marked</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="relative inline-flex h-5 w-7 items-center justify-center rounded bg-gray-100">
          <span className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-red-500 ring-1 ring-white" aria-hidden />
        </span>
        <span className="text-xs text-gray-600">Issue reported</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="inline-flex h-5 w-7 items-center justify-center rounded bg-gray-100 ring-2 ring-primary-500 ring-offset-1" />
        <span className="text-xs text-gray-600">Active</span>
      </div>
    </div>
  </div>

{/* Ad slot at bottom */}
<div className="border-t border-gray-100 pt-3">
  <AdSlot slotId="review_answers_sidebar" />
</div>
</div>
    </aside>
  </div>
</div>
);
}
function QuestionCard({
  q,
  displayNumber,
  onReport,
  isFlagged,
  isReported,
  showExplanation,
  onToggleExplanation,
  showPassage,
  onTogglePassage,
}: {
  q: ReviewQ;
  displayNumber: number;
  onReport: () => void;
  isFlagged: boolean;
  isReported: boolean;
  showExplanation: boolean;
  onToggleExplanation: () => void;
  showPassage: boolean;
  onTogglePassage: () => void;
}) {
  const subjectMeta = useSubjectMeta();
  const meta = subjectMeta(q.subjectArea);

  const status = !isAnswerProvided(q.userAnswer) ? 'unanswered' : q.isCorrect ? 'correct' : 'incorrect';
  const statusBadge = {
    correct: 'bg-green-100 text-green-700',
    incorrect: 'bg-amber-100 text-amber-700',
    unanswered: 'bg-gray-100 text-gray-600',
  }[status];
  const difficultyBadge = {
    easy: 'bg-emerald-50 text-emerald-700',
    medium: 'bg-amber-50 text-amber-700',
    hard: 'bg-primary-50 text-primary-700',
    very_hard: 'bg-rose-50 text-rose-700',
  }[q.difficulty];

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-gray-700">Question {displayNumber}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700">
          <SubjectIcon name={meta.label} className="h-3 w-3" />
          {meta.label}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${difficultyBadge}`}>{DIFFICULTY_LABELS[q.difficulty]}</span>
        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusBadge}`}>{status}</span>
        {isFlagged && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Marked in exam</span>}
      </header>

      {q.passage && (
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50/40 p-3 text-sm">
          <button
            type="button"
            onClick={onTogglePassage}
            className="flex w-full items-center justify-between gap-2 text-left font-semibold text-amber-900"
            aria-expanded={showPassage}
          >
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className={`h-4 w-4 transition-transform ${showPassage ? 'rotate-180' : ''}`}>
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {q.passage.title}
            </span>
            <span className="text-xs font-medium text-amber-700">{showPassage ? 'Hide passage' : 'Show passage'}</span>
          </button>
          {showPassage && (
            <div className="mt-2 text-amber-950">
              <MathText className="text-amber-950">{q.passage.content}</MathText>
            </div>
          )}
        </div>
      )}
    
      <div className="text-gray-900">
        <QuestionContentBlocks blocks={q.contentBlocks} />
        <MathText>{q.questionText}</MathText>
      </div>

      <ReviewAnswerDisplay q={q} />

      <button type="button" onClick={onToggleExplanation} className="mt-4 text-sm font-medium text-primary-600 hover:underline" aria-expanded={showExplanation}>
        {showExplanation ? 'Hide explanation' : 'Show explanation'}
      </button>
      {showExplanation && (
        <div className={`mt-2 rounded-lg p-4 text-sm leading-relaxed ${q.isCorrect ? 'bg-blue-50 text-blue-900' : 'bg-emerald-50 text-emerald-900'}`}>
          <strong className="block mb-1">Explanation</strong>
          <MathText>{q.rationale}</MathText>
        </div>
      )}
    
      <div className="mt-4 flex items-center justify-end border-t border-gray-100 pt-3">
        <button
          type="button"
          onClick={onReport}
          className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-500 hover:border-primary-300 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
          title="Report a content issue with this question to admins"
          disabled={isReported}
        >
          <span className="inline-flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-3.5 w-3.5">
              <path d="M5 21V4" strokeLinecap="round" />
              <path d="M5 4h12l-3 4 3 4H5" strokeLinejoin="round" />
            </svg>
            {isReported ? 'Issue reported' : 'Report a content issue'}
          </span>
        </button>
      </div>
    </article>
  );
}
/** Read-only, type-aware review of the user's answer vs the correct answer. */
function ReviewAnswerDisplay({ q }: { q: ReviewQ }) {
  return (
    <AnswerReview
      type={q.type}
      choices={q.choices}
      matchPrompts={q.matchPrompts}
      correctAnswer={q.correctAnswer}
      correctAnswers={q.correctAnswers}
      correctOrder={q.correctOrder}
      correctMatches={q.correctMatches}
      userAnswer={q.userAnswer}
    />
  );
}
