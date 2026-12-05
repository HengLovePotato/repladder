import { useState } from 'react';
import { useExercises } from '../api/hooks';
import type { Exercise } from '../api/types';
import { EQUIPMENT_LABEL, MUSCLE_LABEL } from '../lib/format';

/** Searchable list of exercises; calls onPick with the chosen exercise. */
export function ExercisePicker({
  onPick,
  onCancel,
  excludeIds = [],
}: {
  onPick: (exercise: Exercise) => void;
  onCancel?: () => void;
  excludeIds?: string[];
}) {
  const [search, setSearch] = useState('');
  const { data, isPending } = useExercises({ search: search.trim() || undefined });
  const list = (data ?? []).filter((e) => !excludeIds.includes(e.id));

  return (
    <div className="card p-3">
      <div className="flex gap-2">
        <input
          className="input"
          placeholder="Search exercises…"
          aria-label="Search exercises"
          value={search}
          autoFocus
          onChange={(e) => setSearch(e.target.value)}
        />
        {onCancel && (
          <button type="button" className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <ul
        className="mt-2 max-h-72 divide-y divide-stone-100 overflow-y-auto"
        aria-label="Exercises"
      >
        {isPending && <li className="px-2 py-3 text-sm text-stone-500">Loading…</li>}
        {!isPending && list.length === 0 && (
          <li className="px-2 py-3 text-sm text-stone-500">No exercises match “{search}”.</li>
        )}
        {list.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              onClick={() => onPick(e)}
              className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left hover:bg-stone-50"
            >
              <span className="font-medium text-stone-900">{e.name}</span>
              <span className="text-xs text-stone-500">
                {MUSCLE_LABEL[e.muscleGroup]} · {EQUIPMENT_LABEL[e.equipment]}
                {e.custom && ' · custom'}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
