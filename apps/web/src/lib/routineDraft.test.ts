import { describe, expect, it } from 'vitest';
import { newSlot, validateRoutine, type RoutineDraft } from './routineDraft';

const bench = { id: 'e1', name: 'Bench Press' };

describe('validateRoutine', () => {
  it('builds the API payload from a valid draft', () => {
    const draft: RoutineDraft = { name: '  Push  ', notes: '', slots: [newSlot(bench)] };
    const result = validateRoutine(draft);
    expect(result).toEqual({
      ok: true,
      value: {
        name: 'Push',
        notes: undefined,
        exercises: [
          {
            exerciseId: 'e1',
            targetSets: 3,
            repMin: 6,
            repMax: 10,
            incrementKg: 2.5,
            startWeightKg: 20,
            restSeconds: 90,
          },
        ],
      },
    });
  });

  it('accepts a comma as decimal separator', () => {
    const slot = { ...newSlot(bench), incrementKg: '1,25' };
    const result = validateRoutine({ name: 'A', notes: '', slots: [slot] });
    expect(result.ok && result.value.exercises[0].incrementKg).toBe(1.25);
  });

  it('reports every problem in plain words', () => {
    const slot = { ...newSlot(bench), repMin: '12', repMax: '8', targetSets: '0', incrementKg: '' };
    const result = validateRoutine({ name: ' ', notes: '', slots: [slot] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toEqual([
        'Give the routine a name.',
        'Bench Press: sets must be a whole number from 1 to 10.',
        'Bench Press: the minimum reps cannot exceed the maximum.',
        'Bench Press: increment must be between 0.25 and 50 kg.',
      ]);
    }
  });

  it('requires at least one exercise', () => {
    const result = validateRoutine({ name: 'Empty', notes: '', slots: [] });
    expect(result).toEqual({ ok: false, errors: ['Add at least one exercise.'] });
  });
});
