import { round2 } from '../../common/utils/numeric.transformer';
import { RecordType } from './personal-record.entity';

/** Above this many reps, rep-max formulas become too unreliable to call a record. */
export const E1RM_MAX_REPS = 12;

/**
 * Estimated one-rep max using the Epley formula: weight × (1 + reps / 30).
 * Returns null when the set cannot give a meaningful estimate.
 */
export function estimateOneRepMax(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > E1RM_MAX_REPS) return null;
  if (reps === 1) return round2(weightKg);
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export interface SetPerformance {
  weightKg: number;
  reps: number;
}

export interface Bests {
  maxWeightKg: number | null;
  bestE1rmKg: number | null;
  bestSessionVolumeKg: number | null;
}

export interface RecordCandidate {
  type: RecordType;
  value: number;
  previousValue: number;
  weightKg: number | null;
  reps: number | null;
}

interface SetPeak {
  value: number;
  weightKg: number;
  reps: number;
}

export interface SessionSummary {
  maxWeight: SetPeak | null;
  bestE1rm: SetPeak | null;
  volumeKg: number;
}

/** Peak values for one exercise within one workout. */
export function summariseSession(sets: SetPerformance[]): SessionSummary {
  let maxWeight: SetPeak | null = null;
  let bestE1rm: SetPeak | null = null;
  let volumeKg = 0;

  for (const set of sets) {
    volumeKg += set.weightKg * set.reps;
    if (set.reps >= 1 && set.weightKg > 0) {
      if (
        !maxWeight ||
        set.weightKg > maxWeight.weightKg ||
        (set.weightKg === maxWeight.weightKg && set.reps > maxWeight.reps)
      ) {
        maxWeight = { value: set.weightKg, weightKg: set.weightKg, reps: set.reps };
      }
    }
    const e1rm = estimateOneRepMax(set.weightKg, set.reps);
    if (e1rm !== null && (!bestE1rm || e1rm > bestE1rm.value)) {
      bestE1rm = { value: e1rm, weightKg: set.weightKg, reps: set.reps };
    }
  }

  return { maxWeight, bestE1rm, volumeKg: round2(volumeKg) };
}

/**
 * Compares one workout's sets for an exercise against all earlier bests.
 * A first-ever session sets the baseline and is not reported as a record,
 * so new users are not flooded with "PRs" on day one.
 */
export function detectRecords(sets: SetPerformance[], previous: Bests): RecordCandidate[] {
  const session = summariseSession(sets);
  const records: RecordCandidate[] = [];

  if (session.maxWeight && previous.maxWeightKg !== null) {
    if (session.maxWeight.value > previous.maxWeightKg) {
      records.push({
        type: RecordType.MAX_WEIGHT,
        value: session.maxWeight.value,
        previousValue: previous.maxWeightKg,
        weightKg: session.maxWeight.weightKg,
        reps: session.maxWeight.reps,
      });
    }
  }

  if (session.bestE1rm && previous.bestE1rmKg !== null) {
    if (session.bestE1rm.value > previous.bestE1rmKg) {
      records.push({
        type: RecordType.EST_1RM,
        value: session.bestE1rm.value,
        previousValue: previous.bestE1rmKg,
        weightKg: session.bestE1rm.weightKg,
        reps: session.bestE1rm.reps,
      });
    }
  }

  if (previous.bestSessionVolumeKg !== null && session.volumeKg > previous.bestSessionVolumeKg) {
    records.push({
      type: RecordType.SESSION_VOLUME,
      value: session.volumeKg,
      previousValue: previous.bestSessionVolumeKg,
      weightKg: null,
      reps: null,
    });
  }

  return records;
}
