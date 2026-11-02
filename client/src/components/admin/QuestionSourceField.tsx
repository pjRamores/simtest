import { useEffect, useState } from 'react';
import { QUESTION_SOURCE_OTHER, QUESTION_SOURCE_PRESETS } from '@/lib/questionSource';

interface Props {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  id?: string;
}

/** Preset question-source dropdown with an "Other" free-text fallback. */
export default function QuestionSourceField({ value, onChange, required, id }: Props) {
  const isPreset = (v: string): boolean => (QUESTION_SOURCE_PRESETS as readonly string[]).includes(v);
  const [otherSelected, setOtherSelected] = useState(() => value !== '' && !isPreset(value));

  useEffect(() => {
    if (value !== '') setOtherSelected(!isPreset(value));
  }, [value]);

  const selectValue = otherSelected ? QUESTION_SOURCE_OTHER : isPreset(value) ? value : '';

  return (
    <div>
      <select
        id={id}
        value={selectValue}
        required={required}
        onChange={(e) => {
          const v = e.target.value;
          if (v === QUESTION_SOURCE_OTHER) {
            setOtherSelected(true);
            if (isPreset(value)) onChange('');
          } else {
            setOtherSelected(false);
            onChange(v);
          }
        }}
        className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
      >
        <option value="">Select source...</option>
        {QUESTION_SOURCE_PRESETS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
        <option value={QUESTION_SOURCE_OTHER}>{QUESTION_SOURCE_OTHER}</option>
      </select>
      {otherSelected && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter source..."
          required={required}
          className="mt-2 w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        />
      )}
    </div>
  );
}
