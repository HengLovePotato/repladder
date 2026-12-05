import { ConflictException } from '@nestjs/common';
import { WorkoutStatus } from './workout.entity';

/**
 * Workout lifecycle:
 *
 *   IN_PROGRESS ──complete──▶ COMPLETED
 *        │
 *        └──────discard────▶ DISCARDED
 *
 * COMPLETED and DISCARDED are terminal. Sets can only change while IN_PROGRESS.
 */
export const WORKOUT_TRANSITIONS: Readonly<Record<WorkoutStatus, readonly WorkoutStatus[]>> = {
  [WorkoutStatus.IN_PROGRESS]: [WorkoutStatus.COMPLETED, WorkoutStatus.DISCARDED],
  [WorkoutStatus.COMPLETED]: [],
  [WorkoutStatus.DISCARDED]: [],
};

export function canTransition(from: WorkoutStatus, to: WorkoutStatus): boolean {
  return WORKOUT_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: WorkoutStatus, to: WorkoutStatus): void {
  if (!canTransition(from, to)) {
    throw new ConflictException(
      `Cannot move a workout from ${from.replace('_', ' ').toLowerCase()} to ${to
        .replace('_', ' ')
        .toLowerCase()}`,
    );
  }
}

export function assertEditable(status: WorkoutStatus): void {
  if (status !== WorkoutStatus.IN_PROGRESS) {
    throw new ConflictException(
      `This workout is ${status.toLowerCase()}; its exercises and sets can no longer be changed`,
    );
  }
}
