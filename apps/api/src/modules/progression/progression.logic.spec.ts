import { SuggestionReason } from '../workouts/workout-exercise.entity';
import { floorToStep, ProgressionRule, suggestNext } from './progression.logic';

const rule: ProgressionRule = {
  targetSets: 3,
  repMin: 6,
  repMax: 10,
  incrementKg: 2.5,
  startWeightKg: 40,
};

const session = (weightKg: number, ...reps: number[]) => ({
  sets: reps.map((r) => ({ weightKg, reps: r })),
});

describe('suggestNext (double progression)', () => {
  it('starts at the configured weight and bottom of the range with no history', () => {
    const s = suggestNext(rule, []);
    expect(s).toMatchObject({ weightKg: 40, reps: 6, reason: SuggestionReason.FIRST_SESSION });
  });

  it('treats a session with no completed sets as no history', () => {
    expect(suggestNext(rule, [{ sets: [] }]).reason).toBe(SuggestionReason.FIRST_SESSION);
  });

  it('adds weight once every working set reaches the top of the range', () => {
    const s = suggestNext(rule, [session(60, 10, 10, 11)]);
    expect(s).toMatchObject({ weightKg: 62.5, reps: 6, reason: SuggestionReason.INCREASE });
  });

  it('ignores lighter warm-up sets when judging the session', () => {
    const s = suggestNext(rule, [
      { sets: [{ weightKg: 20, reps: 5 }, ...session(60, 10, 10, 10).sets] },
    ]);
    expect(s.reason).toBe(SuggestionReason.INCREASE);
    expect(s.weightKg).toBe(62.5);
  });

  it('keeps the weight and asks for one more rep than the weakest set', () => {
    const s = suggestNext(rule, [session(60, 9, 8, 7)]);
    expect(s).toMatchObject({ weightKg: 60, reps: 8, reason: SuggestionReason.ADD_REPS });
  });

  it('never asks for more reps than the top of the range', () => {
    const s = suggestNext(rule, [session(60, 10, 10, 9, 10)]);
    expect(s.reps).toBeLessThanOrEqual(10);
    expect(s.reason).toBe(SuggestionReason.ADD_REPS);
  });

  it('holds the weight after a single missed session', () => {
    const s = suggestNext(rule, [session(60, 6, 5, 4), session(57.5, 10, 10, 10)]);
    expect(s).toMatchObject({ weightKg: 60, reps: 6, reason: SuggestionReason.HOLD });
  });

  it('counts too few working sets as a miss', () => {
    const s = suggestNext(rule, [session(60, 10, 10)]);
    expect(s.reason).toBe(SuggestionReason.HOLD);
  });

  it('deloads about 10 % after two misses in a row at the same weight', () => {
    const s = suggestNext(rule, [session(60, 6, 5, 4), session(60, 5, 5, 5)]);
    // 60 × 0.9 = 54 → rounded down to the 2.5 kg step = 52.5
    expect(s).toMatchObject({ weightKg: 52.5, reps: 6, reason: SuggestionReason.DELOAD });
  });

  it('does not deload when the earlier miss was at a different weight', () => {
    const s = suggestNext(rule, [session(62.5, 5, 5, 5), session(60, 5, 5, 5)]);
    expect(s.reason).toBe(SuggestionReason.HOLD);
    expect(s.weightKg).toBe(62.5);
  });

  it('handles fractional increments without float artefacts', () => {
    const s = suggestNext({ ...rule, incrementKg: 1.25 }, [session(22.5, 10, 10, 10)]);
    expect(s.weightKg).toBe(23.75);
  });

  it('explains every suggestion in plain words', () => {
    expect(suggestNext(rule, [session(60, 10, 10, 10)]).note).toContain('Add 2.5 kg');
  });
});

describe('floorToStep', () => {
  it.each([
    [54, 2.5, 52.5],
    [55, 2.5, 55],
    [20.9, 1.25, 20],
    [10, 0, 10],
  ])('floorToStep(%p, %p) = %p', (value, step, expected) => {
    expect(floorToStep(value, step)).toBe(expected);
  });
});
