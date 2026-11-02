import type { MatchPrompt, QuestionChoice, QuestionType, UserAnswer } from '@simtest/shared';
import MathText from '@/components/MathText';

interface Props {
  type: QuestionType | string;
  choices: QuestionChoice[];
  matchPrompts?: MatchPrompt[];
  value: UserAnswer;
  onChange: (answer: UserAnswer) => void;
  disabled?: boolean;
}

function LabelBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className={`flex h-7 min-w-[1.75rem] shrink-0 items-center justify-center rounded-full px-1 text-sm font-bold ${
        active ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
      }`}
    >
      {label}
    </span>
  );
}

/**
 * Renders the answer controls for any supported question type and reports the
 * user's answer through {@link Props.onChange} using the shared {@link UserAnswer}
 * shape. Choice text supports math/markdown via {@link MathText}.
 */
export default function QuestionAnswerInput({ type, choices, matchPrompts, value, onChange, disabled = false }: Props) {
if (type === 'multiple_response') {
  const selected = Array.isArray(value) ? (value as string[]) : [];
  const toggle = (label: string) => {
    if (disabled) return;
    const next = selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label];
    onChange(next);
  };
  return (
    <fieldset className="mt-6 space-y-3">
      <legend className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">Select all that apply</legend>
      {choices.map((choice) => {
        const isOn = selected.includes(choice.label);
        return (
          <button
            key={choice.label}
            type="button"
            onClick={() => toggle(choice.label)}
            disabled={disabled}
            aria-pressed={isOn}
            className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all ${
                isOn ? 'border-primary-600 bg-primary-50 ring-2 ring-primary-600' : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/40'
            } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-xs font-bold ${
                isOn ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 text-transparent'
              }`}
              aria-hidden
            >
              ∨
            </span>
            <LabelBadge label={choice.label} active={isOn} />
            <span className="flex-1 text-gray-800">
              <MathText inline>{choice.text}</MathText>
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}

if (type === 'ordering') {
  const order: string[] = Array.isArray(value) && value.length === choices.length ? (value as string[]) : choices.map((c) => c.label);
  const textByLabel = new Map(choices.map((c) => [c.label, c.text]));
  const move = (index: number, direction: -1 | 1) => {
    if (disabled) return;
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    const a = next[index];
    const b = next[target];
    if (a === undefined || b === undefined) return;
    next[index] = b;
    next[target] = a;
    onChange(next);
  };
  return (
    <ol className="mt-6 space-y-3">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">Arrange in the correct order</p>
      {order.map((label, index) => (
        <li key={label} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{index + 1}</span>
          <span className="flex-1 text-gray-800">
            <MathText inline>{textByLabel.get(label) ?? label}</MathText>
          </span>
          <span className="flex shrink-0 flex-col gap-1">
            <button
              type="button"
              onClick={() => move(index, -1)}
              disabled={disabled || index === 0}
              aria-label="Move up"
              className="rounded border border-gray-200 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ▲
            </button>
            <button
              type="button"
              onClick={() => move(index, 1)}
              disabled={disabled || index === order.length - 1}
              aria-label="Move down"
              className="rounded border border-gray-200 px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ▼
            </button>
          </span>
        </li>
      ))}
    </ol>
  );
}
if (type === 'matching') {
  const prompts = matchPrompts ?? [];
  const matches = (value && typeof value === 'object' && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const setMatch = (key: string, label: string) => {
    if (disabled) return;
    const next = { ...matches };
    if (label) next[key] = label;
    else delete next[key];
    onChange(next);
  };
  return (
    <div className="mt-6 space-y-3">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">Match each item to the correct option</p>
      {prompts.map((prompt) => (
        <div key={prompt.key} className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-start gap-2">
            <span className="flex h-7 min-w-[1.75rem] shrink-0 items-center justify-center rounded-full bg-gray-100 px-1 text-sm font-bold text-gray-700">{prompt.key}</span>
            <span className="flex-1 text-gray-800">
              <MathText inline>{prompt.text}</MathText>
            </span>
          </div>
          <select
            value={matches[prompt.key] ?? ''}
            onChange={(e) => setMatch(prompt.key, e.target.value)}
            disabled={disabled}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-primary-500 focus:outline-none focus:ring-1
            focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-60 sm:w-64"
          >
            <option value="">Select...</option>
            {choices.map((choice) => (
              <option key={choice.label} value={choice.label}>
                {choice.label}. {choice.text}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}

// multiple_choice / passage_based (single answer)
const selectedLabel = typeof value === 'string' ? value : null;
return (
  <ul className="mt-6 space-y-3">
    {choices.map((choice) => {
      const selected = selectedLabel === choice.label;
      return (
        <li key={choice.label}>
          <button
            type="button"
            onClick={() => onChange(selected ? null : choice.label)}
            disabled={disabled}
            aria-pressed={selected}
            className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all ${
                selected ? 'border-primary-600 bg-primary-50 ring-2 ring-primary-600' : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/40'
            } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <LabelBadge label={choice.label} active={selected} />
            <span className="flex-1 text-gray-800">
              <MathText inline>{choice.text}</MathText>
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);
}
