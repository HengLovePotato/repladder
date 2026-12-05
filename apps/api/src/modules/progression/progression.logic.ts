import { round2 } from '../../common/utils/numeric.transformer';
import { SuggestionReason } from '../workouts/workout-exercise.entity';

/** How a routine slot wants to progress: "3 × 6–10, +2.5 kg". */
export interface ProgressionRule {
  targetSets: number;
  repMin: number;
  repMax: number;
  incrementKg: number;
  startWeightKg: number;
}

/** Completed sets of one earlier session of the same exercise. */
export interface PastSession {
  sets: Array<{ weightKg: number; reps: number }>;
}

export interface Suggestion {
  weightKg: number;
  reps: number;
  reason: SuggestionReason;
  note: string;
}

/** Deloads drop the working weight by this fraction after repeated misses. */
export const DELOAD_FACTOR = 0.9;

/** Rounds down to the nearest multiple of the plate increment (e.g. 54 → 52.5). */
export function floorToStep(value: number, step: number): number {
  if (step <= 0) return round2(value);
  return round2(Math.floor(value / step + 1e-9) * step);
}

interface Evaluated {
  workingWeight: number;
  workingSets: number[];
  hitTop: boolean;
  missed: boolean;
}

/**
 * The working weight is the heaviest weight used; warm-ups at lighter weights
 * are ignored. A session "hits the top" when every target set reached repMax,
 * and "misses" when it had too few working sets or any fell below repMin.
 */
function evaluate(session: PastSession, rule: ProgressionRule): Evaluated | null {
  if (!session.sets.length) return null;
  const workingWeight = Math.max(...session.sets.map((s) => s.weightKg));
  const workingSets = session.sets.filter((s) => s.weightKg === workingWeight).map((s) => s.reps);
  const enoughSets = workingSets.length >= rule.targetSets;
  return {
    workingWeight,
    workingSets,
    hitTop: enoughSets && workingSets.every((r) => r >= rule.repMax),
    missed: !enoughSets || workingSets.some((r) => r < rule.repMin),
  };
}

/**
 * Double progression: stay at a weight and add reps until every set reaches the
 * top of the rep range, then add weight and drop back to the bottom of the range.
 * Two missed sessions in a row at the same weight trigger a 10 % deload.
 *
 * @param history completed sessions of this exercise, most recent first
 */
export function suggestNext(rule: ProgressionRule, history: PastSession[]): Suggestion {
  const last = history.length ? evaluate(history[0], rule) : null;

  if (!last) {
    return {
      weightKg: round2(rule.startWeightKg),
      reps: rule.repMin,
      reason: SuggestionReason.FIRST_SESSION,
      note: `Start at ${fmt(rule.startWeightKg)} kg and aim for ${rule.repMin} reps.`,
    };
  }

  if (last.hitTop) {
    const next = round2(last.workingWeight + rule.incrementKg);
    return {
      weightKg: next,
      reps: rule.repMin,
      reason: SuggestionReason.INCREASE,
      note: `All sets hit ${rule.repMax} reps last time. Add ${fmt(rule.incrementKg)} kg.`,
    };
  }

  if (last.missed) {
    const previous = history.length > 1 ? evaluate(history[1], rule) : null;
    if (previous && previous.missed && previous.workingWeight === last.workingWeight) {
      const deload = floorToStep(last.workingWeight * DELOAD_FACTOR, rule.incrementKg);
      return {
        weightKg: Math.max(deload, 0),
        reps: rule.repMin,
        reason: SuggestionReason.DELOAD,
        note: `Missed ${rule.repMin} reps twice at ${fmt(last.workingWeight)} kg. Deload ~10 % and build back up.`,
      };
    }
    return {
      weightKg: last.workingWeight,
      reps: rule.repMin,
      reason: SuggestionReason.HOLD,
      note: `Fell short last time. Repeat ${fmt(last.workingWeight)} kg for ${rule.repMin}+ reps.`,
    };
  }

  const lowest = Math.min(...last.workingSets.slice(0, rule.targetSets));
  const reps = Math.min(rule.repMax, Math.max(rule.repMin, lowest + 1));
  return {
    weightKg: last.workingWeight,
    reps,
    reason: SuggestionReason.ADD_REPS,
    note: `Same weight, aim for ${reps} reps on every set (top of range is ${rule.repMax}).`,
  };
}

function fmt(kg: number): string {
  return Number.isInteger(kg) ? String(kg) : kg.toFixed(2).replace(/0$/, '');
}
