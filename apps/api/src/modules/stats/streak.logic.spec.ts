import { addDays, computeStreak, localDateKey, recentWeeks, weekStartKey } from './streak.logic';

describe('week helpers', () => {
  it('uses the user time zone to decide the calendar date', () => {
    const instant = new Date('2026-12-06T20:30:00Z'); // Sunday evening UTC
    expect(localDateKey(instant, 'UTC')).toBe('2026-12-06');
    expect(localDateKey(instant, 'Asia/Kuala_Lumpur')).toBe('2026-12-07'); // already Monday
  });

  it('starts weeks on Monday', () => {
    expect(weekStartKey(new Date('2026-12-06T12:00:00Z'), 'UTC')).toBe('2026-11-30');
    expect(weekStartKey(new Date('2026-12-07T00:00:00Z'), 'UTC')).toBe('2026-12-07');
  });

  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(weekStartKey(new Date('2027-01-01T10:00:00Z'), 'UTC')).toBe('2026-12-28');
  });

  it('lists recent weeks oldest first', () => {
    expect(recentWeeks(3, new Date('2026-12-09T10:00:00Z'), 'UTC')).toEqual([
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
    ]);
  });
});

describe('computeStreak', () => {
  const now = new Date('2026-12-09T12:00:00Z'); // Wednesday, week of 2026-12-07
  const at = (iso: string) => new Date(iso);

  it('counts consecutive past weeks that met the goal', () => {
    const r = computeStreak(
      [
        at('2026-11-23T10:00:00Z'),
        at('2026-11-25T10:00:00Z'),
        at('2026-12-01T10:00:00Z'),
        at('2026-12-03T10:00:00Z'),
      ],
      2,
      now,
      'UTC',
    );
    expect(r).toEqual({ thisWeek: 0, streakWeeks: 2, currentWeekMet: false });
  });

  it('adds the current week once it meets the goal', () => {
    const r = computeStreak(
      [at('2026-12-01T10:00:00Z'), at('2026-12-07T10:00:00Z'), at('2026-12-08T10:00:00Z')],
      1,
      now,
      'UTC',
    );
    expect(r.streakWeeks).toBe(2);
    expect(r.thisWeek).toBe(2);
    expect(r.currentWeekMet).toBe(true);
  });

  it('breaks on a past week below the goal', () => {
    const r = computeStreak(
      [at('2026-11-16T10:00:00Z'), at('2026-11-17T10:00:00Z'), at('2026-12-01T10:00:00Z')],
      2,
      now,
      'UTC',
    );
    expect(r.streakWeeks).toBe(0);
  });

  it('returns zero for no workouts', () => {
    expect(computeStreak([], 3, now, 'UTC')).toEqual({
      thisWeek: 0,
      streakWeeks: 0,
      currentWeekMet: false,
    });
  });
});
