/**
 * Week maths in the user's own time zone. Weeks start on Monday (ISO 8601).
 * Dates are handled as "YYYY-MM-DD" keys so arithmetic never crosses a DST edge.
 */

const DAY_MS = 86_400_000;

/** Calendar date of an instant as seen in `timeZone`, as YYYY-MM-DD. */
export function localDateKey(date: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Monday of the week containing `date` in `timeZone`, as YYYY-MM-DD. */
export function weekStartKey(date: Date, timeZone: string): string {
  const key = localDateKey(date, timeZone);
  const [y, m, d] = key.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
  return addDays(key, -((weekday + 6) % 7));
}

/** The last `count` week-start keys, oldest first, ending with the current week. */
export function recentWeeks(count: number, now: Date, timeZone: string): string[] {
  const current = weekStartKey(now, timeZone);
  return Array.from({ length: count }, (_, i) => addDays(current, -7 * (count - 1 - i)));
}

export interface StreakResult {
  /** Completed workouts in the current (unfinished) week. */
  thisWeek: number;
  /** Consecutive weeks that met the goal, counting the current week only once it is met. */
  streakWeeks: number;
  /** True when the current week has already met the goal. */
  currentWeekMet: boolean;
}

/**
 * A streak is the number of consecutive weeks with at least `weeklyGoal`
 * completed workouts. The running week never breaks a streak: if it has not met
 * the goal yet, the streak is counted from last week backwards.
 */
export function computeStreak(
  completedAt: Date[],
  weeklyGoal: number,
  now: Date,
  timeZone: string,
): StreakResult {
  const counts = new Map<string, number>();
  for (const at of completedAt) {
    const key = weekStartKey(at, timeZone);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const current = weekStartKey(now, timeZone);
  const thisWeek = counts.get(current) ?? 0;
  const currentWeekMet = thisWeek >= weeklyGoal;

  let streakWeeks = currentWeekMet ? 1 : 0;
  let cursor = addDays(current, -7);
  while ((counts.get(cursor) ?? 0) >= weeklyGoal) {
    streakWeeks += 1;
    cursor = addDays(cursor, -7);
  }

  return { thisWeek, streakWeeks, currentWeekMet };
}
