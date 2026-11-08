import type { MatchPrompt, QuestionChoice, QuestionType, UserAnswer } from '@simtest/shared';
import MathText from '../../components/MathText';

interface Props {
  type: QuestionType | string;
  choices: QuestionChoice[];
  matchPrompts?: MatchPrompt[] | null;
  correctAnswer?: string | null;
  correctAnswers?: string[] | null;
  correctOrder?: string[] | null;
  correctMatches?: Record<string, string> | null;
  userAnswer: UserAnswer;
}

/**
 * Read-only, type-aware display of a graded answer: highlights the correct
 * answer(s) and the user's selection for every supported question type.
 */
export default function AnswerReview({ type, choices, matchPrompts, correctAnswer, correctAnswers, correctOrder, correctMatches, userAnswer }: Props) {
  const textByLabel = new Map(choices.map((c) => [c.label, c.text]));
if (type === 'multiple_response') {
  const correct = new Set(correctAnswers ?? []);
  const user = new Set(Array.isArray(userAnswer) ? (userAnswer as string[]) : []);
  return (
    <ul className="mt-4 space-y-2">
      {choices.map((c) => {
        const isCorrect = correct.has(c.label);
        const isUser = user.has(c.label);
        let cls = 'border-gray-200 bg-white text-gray-700';
        let mark: React.ReactNode = null;
        if (isCorrect && isUser) {
          cls = 'border-green-300 bg-green-50 text-green-800';
          mark = <span className="text-green-600">√ Your answer</span>;
        } else if (isCorrect && !isUser) {
          cls = 'border-green-300 bg-green-50 text-green-800';
          mark = <span className="text-green-600">√ Correct answer (missed)</span>;
        } else if (!isCorrect && isUser) {
          cls = 'border-amber-300 bg-amber-50 text-amber-800';
          mark = <span className="text-amber-600">× Your answer</span>;
        }
        return (
          <li key={c.label} className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${cls}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700">{c.label}</span>
            <span className="flex-1">
              <MathText inline>{c.text}</MathText>
            </span>
            {mark && <span className="whitespace-nowrap text-xs font-semibold">{mark}</span>}
          </li>
        );
      })}
    </ul>
  );
}

if (type === 'ordering') {
  const correct = correctOrder ?? [];
  const userOrder = Array.isArray(userAnswer) ? (userAnswer as string[]) : [];
  const renderList = (labels: string[], compareTo?: string[]) => (
    <ol className="space-y-1.5">
      {labels.map((label, i) => {
        const ok = compareTo ? compareTo[i] === label : true;
        return (
          <li
            key={`${label}-${i}`}
            className={`flex items-center gap-2 rounded-md border p-2 text-sm ${ok ? 'border-green-300 bg-green-50 text-green-800' : 'border-amber-300 bg-amber-50 text-amber-800'}`}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700">{i + 1}</span>
            <span className="flex-1">
              <MathText inline>{textByLabel.get(label) ?? label}</MathText>
            </span>
          </li>
        );
      })}
    </ol>
  );
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">Correct order</p>
        {renderList(correct)}
      </div>
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">Your order</p>
        {userOrder.length > 0 ? renderList(userOrder, correct) : <p className="rounded-md border border-gray-200 bg-gray-50 p-2 text-sm text-gray-500">Not answered</p>}
      </div>
    </div>
  );
}

if (type === 'matching') {
  const prompts = matchPrompts ?? [];
  const correct = correctMatches ?? {};
  const user = userAnswer && typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? (userAnswer as Record<string, string>) : {};
  return (
    <div className="mt-4 space-y-2">
      {prompts.map((prompt) => {
        const userLabel = user[prompt.key];
        const correctLabel = correct[prompt.key];
        const ok = Boolean(userLabel) && userLabel === correctLabel;
        return (
          <div key={prompt.key} className={`rounded-lg border p-3 text-sm ${ok ? 'border-green-300 bg-green-50' : 'border-amber-300 bg-amber-50'}`}>
            <div className="font-medium text-gray-800">
              <MathText inline>{prompt.text}</MathText>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs">
              <span className={ok ? 'text-green-700' : 'text-amber-700'}>Your answer: {userLabel ? `${userLabel}. ${textByLabel.get(userLabel) ?? ''}` : '-'}</span>
              {!ok && <span className="text-green-700">Correct: {correctLabel ? `${correctLabel}. ${textByLabel.get(correctLabel) ?? ''}` : '-'}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// multiple_choice / passage_based
const correctLabel = typeof correctAnswer === 'string' ? correctAnswer : null;
const userLabel = typeof userAnswer === 'string' ? userAnswer : null;
return (
  <ul className="mt-4 space-y-2">
    {choices.map((c) => {
      const isCorrect = c.label === correctLabel;
      const isUser = c.label === userLabel;
      let cls = 'border-gray-200 bg-white text-gray-700';
      let mark: React.ReactNode = null;
      if (isCorrect) {
        cls = 'border-green-300 bg-green-50 text-green-800';
        mark = <span className="text-green-600">Correct answer</span>;
      }
      if (isUser && !isCorrect) {
        cls = 'border-amber-300 bg-amber-50 text-amber-800';
        mark = <span className="text-amber-600">Your answer</span>;
      } else if (isUser && isCorrect) {
        mark = <span className="text-green-600">Your answer</span>;
      }
      return (
        <li key={c.label} className={`flex items-start gap-3 rounded-lg border p-3 text-sm ${cls}`}>
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-xs font-bold text-gray-700">{c.label}</span>
          <span className="flex-1">
            <MathText inline>{c.text}</MathText>
          </span>
          {mark && <span className="whitespace-nowrap text-xs font-semibold">{mark}</span>}
        </li>
      );
    })}
  </ul>
);
}
