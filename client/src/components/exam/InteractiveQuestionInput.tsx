import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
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

type ChoiceInputProps = {
  choices: QuestionChoice[];
  value: UserAnswer;
  onChange: (answer: UserAnswer) => void;
  disabled: boolean;
};

/**
 * Certification-template answer input. Same {@link UserAnswer} contract as
 * `QuestionAnswerInput`, but ordering and matching use drag-and-drop
 * {@dnd-kit} with keyboard support and an accessible dropdown fallback for
 * matching. Multiple-choice and multiple-response use radios/checkboxes.
 */
export default function InteractiveQuestionInput({ type, choices, matchPrompts, value, onChange, disabled = false }: Props) {
  if (type === 'multiple_response') {
    return <MultipleResponse choices={choices} value={value} onChange={onChange} disabled={disabled} />
  }
  if (type === 'ordering') {
    return <Ordering choices={choices} value={value} onChange={onChange} disabled={disabled} />
  }
  if (type === 'matching') {
    return <Matching choices={choices} matchPrompts={matchPrompts ?? []} value={value} onChange={onChange} disabled={disabled} />
  }
  return <SingleChoice choices={choices} value={value} onChange={onChange} disabled={disabled} />
}

function LabelBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className={`flex h-7 min-w-[1.75rem] shrink-0 items-center justify-center rounded-full px-1 text-sm font-bold ${
        active ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
      }`}>
      {label}
    </span>
  );
}

// -- Multiple choice / passage_based --------------------------------------------------------

function SingleChoice({ choices, value, onChange, disabled }: ChoiceInputProps) {
  const selected = typeof value === 'string' ? value : null;
  return (
    <ul className="mt-6 space-y-3">
      {choices.map((choice) => {
        const isOn = selected === choice.label;
        return (
          <li key={choice.label}>
            <button
              type="button"
              onClick={() => onChange(isOn ? null : choice.label)}
              disabled={disabled}
              aria-pressed={isOn}
              className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-all ${
                isOn ? 'border-primary-600 bg-primary-50 ring-2 ring-primary-600' : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/40'
              } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <LabelBadge label={choice.label} active={isOn} />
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

// --- Multiple response -----

function MultipleResponse({ choices, value, onChange, disabled }: ChoiceInputProps) {
  const selected = Array.isArray(value) ? (value as string[]) : [];
  const toggle = (label: string) => {
    if (disabled) return;
    onChange(selected.includes(label) ? selected.filter((l) => l !== label) : [...selected, label]);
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
            >
              <span aria-hidden="true">∨</span>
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

// --- Ordering (drag to reorder) -----

function Ordering({ choices, value, onChange, disabled }: ChoiceInputProps) {
  const order = Array.isArray(value) && value.length === choices.length ? (value as string[]) : choices.map((c) => c.label);
  const textByLabel = new Map(choices.map((c) => [c.label, c.text]));
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = order.indexOf(String(active.id));
    const newIndex = order.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(order, oldIndex, newIndex));
  };

  return (
    <div className="mt-6">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Drag the items into the correct order</p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={disabled ? undefined : handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className="space-y-2">
            {order.map((label, index) => (
              <SortableRow key={label} id={label} position={index + 1} text={textByLabel.get(label) ?? label} disabled={disabled} />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SortableRow({ id, position, text, disabled }: { id: string; position: number; text: string; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    disabled,
  });
  const style = { transform: CSS.Transform.toString(transform), transition };
  return (
    <li ref={setNodeRef} style={style} className={`flex items-center gap-3 rounded-lg border bg-white p-3 ${isDragging ? 'border-primary-400 shadow-md' : 'border-gray-200'}`}>
      <button
        type="button"
        {...attributes}
        {...listeners}
        disabled={disabled}
        aria-label="Drag to reorder"
        className={`shrink-0 rounded px-1 text-lg leading-none text-gray-400 ${disabled ? 'cursor-not-allowed' : 'cursor-grab hover:text-gray-600 active:cursor-grabbing'}`}
      >
        #
      </button>
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{position}</span>
      <span className="flex-1 text-gray-800">
        <MathText inline>{text}</MathText>
      </span>
    </li>
  );
}

// --- Matching (drag chips into prompt slots) ---

function Matching({
  choices,
  matchPrompts,
  value,
  onChange,
  disabled,
}: {
  choices: QuestionChoice[];
  matchPrompts: MatchPrompt[];
  value: UserAnswer;
  onChange: (answer: UserAnswer) => void;
  disabled: boolean;
}) {
  const matches = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, string>) : {};
  const textByLabel = new Map(choices.map((c) => [c.label, c.text]));
  const assignedLabels = new Set(Object.values(matches));
  const pool = choices.filter((c) => !assignedLabels.has(c.label));

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor));

  const assign = (label: string, promptKey: string | null) => {
    if (disabled) return;
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(matches)) {
      if (v !== label) next[k] = v;
    }
    if (promptKey) next[promptKey] = label;
    onChange(next);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    if (!activeId.startsWith('resp:')) return;
    const label = activeId.slice('resp:'.length);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId) return;
    if (overId === 'pool') assign(label, null);
    else if (overId.startsWith('prompt:')) assign(label, overId.slice('prompt:'.length));
  };

  return (
    <div className="mt-6">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Drag each response onto its matching prompt</p>
      <DndContext sensors={sensors} onDragEnd={disabled ? undefined : handleDragEnd}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            {matchPrompts.map((prompt) => {
              const label = matches[prompt.key];
              return (
                <PromptSlot
                  key={prompt.key}
                  prompt={prompt}
                  assignedLabel={label}
                  assignedText={label ? textByLabel.get(label) : undefined}
                  choices={choices}
                  disabled={disabled}
                  onSelect={(l) => assign(l, l ? prompt.key : null)}
                  onClear={() => assign(label ?? '', null)}
                />
              );
            })}
          </div>
          <ResponsePool pool={pool} disabled={disabled} />
        </div>
      </DndContext>
    </div>
  );
}

function ResponseChip({ label, text, disabled }: { label: string; text: string | undefined; disabled: boolean }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `resp:${label}`,
    disabled,
  });
  const style = transform ? { transform: CSS.Translate.toString(transform), zIndex: isDragging ? 50 : undefined } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm ${
        isDragging ? 'border-primary-400 shadow-md' : 'border-gray-200'
      } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-grab active:cursor-grabbing'}`}
    >
      <LabelBadge label={label} active={false} />
      <span className="flex-1 text-gray-800">
        <MathText inline>{text ?? ''}</MathText>
      </span>
    </div>
  );
}
function PromptSlot({
  prompt,
  assignedLabel,
  assignedText,
  choices,
  disabled,
  onSelect,
  onClear,
}: {
  prompt: MatchPrompt;
  assignedLabel: string | undefined;
  assignedText: string | undefined;
  choices: QuestionChoice[];
  disabled: boolean;
  onSelect: (label: string) => void;
  onClear: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `prompt:${prompt.key}` });
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3">
      <div className="flex items-start gap-2">
        <span className="flex h-7 min-w-[1.75rem] shrink-0 items-center justify-center rounded-full bg-gray-100 px-1 text-sm font-bold text-gray-700">{prompt.key}</span>
        <span className="flex-1 text-gray-800">
          <MathText inline>{prompt.text}</MathText>
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={`mt-2 min-h-[2.75rem] rounded-md border-2 border-dashed p-1 transition-colors ${isOver ? 'border-primary-400 bg-primary-50' : 'border-gray-200'}`}
      >
        {assignedLabel ? (
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <ResponseChip label={assignedLabel} text={assignedText} disabled={disabled} />
            </div>
            <button
              type="button"
              onClick={onClear}
              disabled={disabled}
              aria-label="Clear match"
              className="shrink-0 rounded p-1 text-xs text-gray-400 hover:text-rose-600 disabled:opacity-40"
            >
              ×
            </button>
          </div>
        ) : (
          <span className="flex h-9 items-center px-2 text-xs text-gray-400">Drop a response here</span>
        )}
      </div>
      {/* Accessible fallback: keyboard / touch users can pick from a list. */}
      <select
        value={assignedLabel ?? ''}
        onChange={(e) => (e.target.value ? onSelect(e.target.value) : onClear())}
        disabled={disabled}
        aria-label={`Match for prompt ${prompt.key}`}
        className="mt-2 w-full rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-700 focus:border-primary-500 focus:outline-none focus:ring-1
        focus:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <option value="">Select...</option>
        {choices.map((choice) => (
          <option key={choice.label} value={choice.label}>
            {choice.label}. {choice.text}
          </option>
        ))}
      </select>
    </div>
  );
}

function ResponsePool({ pool, disabled }: { pool: QuestionChoice[]; disabled: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'pool' });
  return (
    <div
      ref={setNodeRef}
      className={`h-fit rounded-lg border-2 border-dashed p-3 transition-colors ${isOver ? 'border-primary-400 bg-primary-50' : 'border-gray-200 bg-gray-50/60'}`}
    >
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">Responses</p>
      {pool.length === 0 ? (
        <p className="px-1 py-2 text-xs text-gray-400">All responses have been matched.</p>
      ) : (
        <div className="space-y-2">
          {pool.map((choice) => (
            <ResponseChip key={choice.label} label={choice.label} text={choice.text} disabled={disabled} />
          ))}
        </div>
      )}
    </div>
  );
}
