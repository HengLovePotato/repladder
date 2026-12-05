import { useState } from 'react';
import type { WorkoutSet } from '../api/types';
import { kg } from '../lib/format';
import { CheckIcon, TrashIcon } from './icons';

export interface SetChange {
  weightKg?: number | null;
  reps?: number | null;
  completed?: boolean;
}

const parse = (value: string): number | null => {
  if (value.trim() === '') return null;
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/**
 * One editable set. Inputs are local until blur (or tick) so typing never waits
 * on the network; ticking sends the current values and marks the set done.
 */
export function SetRow({
  set,
  index,
  disabled,
  onChange,
  onRemove,
}: {
  set: WorkoutSet;
  index: number;
  disabled?: boolean;
  onChange: (change: SetChange) => void;
  onRemove?: () => void;
}) {
  const [weight, setWeight] = useState(set.weightKg === null ? '' : kg(set.weightKg));
  const [reps, setReps] = useState(set.reps === null ? '' : String(set.reps));
  const [syncedFrom, setSyncedFrom] = useState(set);

  // Adopt server values when the set object changes (e.g. after another edit).
  if (syncedFrom !== set) {
    setSyncedFrom(set);
    setWeight(set.weightKg === null ? '' : kg(set.weightKg));
    setReps(set.reps === null ? '' : String(set.reps));
  }

  const weightValue = parse(weight);
  const repsValue = parse(reps);
  const canComplete = weightValue !== null && repsValue !== null;
  const target =
    set.targetReps !== null && set.targetWeightKg !== null
      ? `${kg(set.targetWeightKg)} × ${set.targetReps}`
      : null;

  const commit = () => {
    const change: SetChange = {};
    if (weightValue !== set.weightKg) change.weightKg = weightValue;
    if (repsValue !== set.reps) change.reps = repsValue;
    if (Object.keys(change).length) onChange(change);
  };

  return (
    <div
      className={`grid grid-cols-[2rem_1fr_1fr_auto] items-center gap-2 rounded-xl px-2 py-1.5 sm:grid-cols-[2rem_6rem_1fr_1fr_auto] ${
        set.completed ? 'bg-emerald-50' : ''
      }`}
      data-testid="set-row"
    >
      <span className="text-center text-sm font-bold text-stone-500">{index + 1}</span>
      <span className="hidden text-xs text-stone-500 sm:block" title="Target">
        {target ?? '—'}
      </span>
      <div className="relative">
        <input
          className="input pr-8 text-center font-semibold"
          aria-label={`Weight for set ${index + 1} (kg)`}
          inputMode="decimal"
          value={weight}
          disabled={disabled}
          onChange={(e) => setWeight(e.target.value)}
          onBlur={commit}
          placeholder="kg"
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">
          kg
        </span>
      </div>
      <div className="relative">
        <input
          className="input pr-10 text-center font-semibold"
          aria-label={`Reps for set ${index + 1}`}
          inputMode="numeric"
          value={reps}
          disabled={disabled}
          onChange={(e) => setReps(e.target.value)}
          onBlur={commit}
          placeholder="reps"
        />
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-400">
          reps
        </span>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={set.completed ? `Undo set ${index + 1}` : `Complete set ${index + 1}`}
          aria-pressed={set.completed}
          disabled={disabled || (!set.completed && !canComplete)}
          onClick={() =>
            onChange(
              set.completed
                ? { completed: false }
                : { weightKg: weightValue, reps: repsValue, completed: true },
            )
          }
          className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors disabled:opacity-40 ${
            set.completed
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-stone-300 bg-white text-stone-400 hover:border-emerald-500 hover:text-emerald-600'
          }`}
        >
          <CheckIcon size={20} strokeWidth={3} />
        </button>
        {onRemove && (
          <button
            type="button"
            aria-label={`Remove set ${index + 1}`}
            disabled={disabled}
            onClick={onRemove}
            className="flex h-10 w-8 items-center justify-center rounded-lg text-stone-400 hover:text-red-600"
          >
            <TrashIcon size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
