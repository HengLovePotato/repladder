import { ConflictException } from '@nestjs/common';
import { WorkoutStatus } from './workout.entity';
import { assertEditable, assertTransition, canTransition } from './workout-state';

const { IN_PROGRESS, COMPLETED, DISCARDED } = WorkoutStatus;

describe('workout state machine', () => {
  it.each([
    [IN_PROGRESS, COMPLETED, true],
    [IN_PROGRESS, DISCARDED, true],
    [COMPLETED, IN_PROGRESS, false],
    [COMPLETED, DISCARDED, false],
    [DISCARDED, COMPLETED, false],
    [IN_PROGRESS, IN_PROGRESS, false],
  ])('%s → %s allowed: %s', (from, to, allowed) => {
    expect(canTransition(from, to)).toBe(allowed);
  });

  it('throws a 409 for an illegal transition', () => {
    expect(() => assertTransition(COMPLETED, DISCARDED)).toThrow(ConflictException);
  });

  it('only allows editing while in progress', () => {
    expect(() => assertEditable(IN_PROGRESS)).not.toThrow();
    expect(() => assertEditable(COMPLETED)).toThrow(/completed/);
    expect(() => assertEditable(DISCARDED)).toThrow(ConflictException);
  });
});
