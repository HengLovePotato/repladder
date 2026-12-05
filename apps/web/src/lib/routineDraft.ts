import type { Exercise, Routine, SaveRoutineInput } from '../api/types';

export interface SlotDraft {
  key: string;
  exercise: Pick<Exercise, 'id' | 'name'>;
  targetSets: string;
  repMin: string;
  repMax: string;
  incrementKg: string;
  startWeightKg: string;
  restSeconds: string;
}

export interface RoutineDraft {
  name: string;
  notes: string;
  slots: SlotDraft[];
}

let keySeq = 0;
const nextKey = () => `slot-${++keySeq}`;

export function draftFromRoutine(r: Routine): RoutineDraft {
  return {
    name: r.name,
    notes: r.notes ?? '',
    slots: r.exercises.map((e) => ({
      key: nextKey(),
      exercise: { id: e.exercise.id, name: e.exercise.name },
      targetSets: String(e.targetSets),
      repMin: String(e.repMin),
      repMax: String(e.repMax),
      incrementKg: String(e.incrementKg),
      startWeightKg: String(e.startWeightKg),
      restSeconds: String(e.restSeconds),
    })),
  };
}

export function newSlot(exercise: Pick<Exercise, 'id' | 'name'>): SlotDraft {
  return {
    key: nextKey(),
    exercise,
    targetSets: '3',
    repMin: '6',
    repMax: '10',
    incrementKg: '2.5',
    startWeightKg: '20',
    restSeconds: '90',
  };
}

/**
 * Mirrors the API's validation so mistakes are caught before a round trip.
 * Returns the payload, or a list of human-readable problems.
 */
export function validateRoutine(
  draft: RoutineDraft,
): { ok: true; value: SaveRoutineInput } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!draft.name.trim()) errors.push('Give the routine a name.');
  if (draft.name.trim().length > 80) errors.push('Name must be at most 80 characters.');
  if (!draft.slots.length) errors.push('Add at least one exercise.');

  const num = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(',', '.')));
  const exercises = draft.slots.map((s) => {
    const v = {
      exerciseId: s.exercise.id,
      targetSets: num(s.targetSets),
      repMin: num(s.repMin),
      repMax: num(s.repMax),
      incrementKg: num(s.incrementKg),
      startWeightKg: num(s.startWeightKg),
      restSeconds: num(s.restSeconds),
    };
    const name = s.exercise.name;
    if (!Number.isInteger(v.targetSets) || v.targetSets < 1 || v.targetSets > 10)
      errors.push(`${name}: sets must be a whole number from 1 to 10.`);
    if (!Number.isInteger(v.repMin) || !Number.isInteger(v.repMax) || v.repMin < 1 || v.repMax > 50)
      errors.push(`${name}: reps must be whole numbers from 1 to 50.`);
    else if (v.repMin > v.repMax)
      errors.push(`${name}: the minimum reps cannot exceed the maximum.`);
    if (!(v.incrementKg >= 0.25 && v.incrementKg <= 50))
      errors.push(`${name}: increment must be between 0.25 and 50 kg.`);
    if (!(v.startWeightKg >= 0 && v.startWeightKg <= 1000))
      errors.push(`${name}: start weight must be between 0 and 1000 kg.`);
    if (!Number.isInteger(v.restSeconds) || v.restSeconds < 0 || v.restSeconds > 900)
      errors.push(`${name}: rest must be 0–900 seconds.`);
    return v;
  });

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: { name: draft.name.trim(), notes: draft.notes.trim() || undefined, exercises },
  };
}
