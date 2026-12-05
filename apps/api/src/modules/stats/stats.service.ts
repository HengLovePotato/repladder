import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { round2 } from '../../common/utils/numeric.transformer';
import { UsersService } from '../users/users.service';
import { StatsSummaryDto, WeeklyVolumeDto } from './dto/stats.dto';
import { computeStreak, recentWeeks, weekStartKey } from './streak.logic';

/** Look back this far for streaks; a longer streak is reported as at least this long. */
const STREAK_LOOKBACK_DAYS = 7 * 104;

@Injectable()
export class StatsService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly users: UsersService,
  ) {}

  async summary(userId: string, now = new Date()): Promise<StatsSummaryDto> {
    const user = await this.users.findById(userId);
    const since = new Date(now.getTime() - STREAK_LOOKBACK_DAYS * 86_400_000);

    const finished: Array<{ finished_at: Date }> = await this.dataSource.query(
      `SELECT finished_at FROM workouts
        WHERE owner_id = $1 AND status = 'COMPLETED' AND finished_at >= $2`,
      [userId, since],
    );
    const [totals] = await this.dataSource.query(
      `SELECT count(*)::int AS total, max(finished_at) AS last
         FROM workouts WHERE owner_id = $1 AND status = 'COMPLETED'`,
      [userId],
    );
    const [volume] = await this.dataSource.query(
      `SELECT coalesce(sum(s.weight_kg * s.reps), 0) AS volume
         FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         JOIN workout_sets s ON s.workout_exercise_id = we.id AND s.completed
        WHERE w.owner_id = $1 AND w.status = 'COMPLETED' AND w.finished_at >= $2`,
      [userId, new Date(now.getTime() - 7 * 86_400_000)],
    );

    const streak = computeStreak(
      finished.map((r) => r.finished_at),
      user.weeklyGoal,
      now,
      user.timezone,
    );
    return {
      weeklyGoal: user.weeklyGoal,
      ...streak,
      totalWorkouts: totals.total,
      volumeLast7DaysKg: round2(Number(volume.volume)),
      lastWorkoutAt: totals.last ?? null,
    };
  }

  /** Training volume per week and muscle group for the last `weeks` weeks, oldest first. */
  async weeklyVolume(userId: string, weeks: number, now = new Date()): Promise<WeeklyVolumeDto[]> {
    const user = await this.users.findById(userId);
    const keys = recentWeeks(weeks, now, user.timezone);
    // Pad one day either side of the window so time-zone offsets cannot drop rows.
    const from = new Date(Date.parse(`${keys[0]}T00:00:00Z`) - 86_400_000);

    const rows: Array<{
      workout_id: string;
      finished_at: Date;
      muscle_group: string;
      volume: string;
    }> = await this.dataSource.query(
      `SELECT w.id AS workout_id, w.finished_at, e.muscle_group,
              sum(s.weight_kg * s.reps) AS volume
         FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         JOIN exercises e ON e.id = we.exercise_id
         JOIN workout_sets s ON s.workout_exercise_id = we.id AND s.completed
        WHERE w.owner_id = $1 AND w.status = 'COMPLETED' AND w.finished_at >= $2
        GROUP BY w.id, w.finished_at, e.muscle_group`,
      [userId, from],
    );

    const buckets = new Map<string, WeeklyVolumeDto & { ids: Set<string> }>(
      keys.map((k) => [
        k,
        { weekStart: k, workouts: 0, volumeKg: 0, byMuscle: {}, ids: new Set() },
      ]),
    );
    for (const row of rows) {
      const bucket = buckets.get(weekStartKey(row.finished_at, user.timezone));
      if (!bucket) continue;
      const v = Number(row.volume);
      bucket.ids.add(row.workout_id);
      bucket.volumeKg = round2(bucket.volumeKg + v);
      bucket.byMuscle[row.muscle_group] = round2((bucket.byMuscle[row.muscle_group] ?? 0) + v);
    }
    return [...buckets.values()].map(({ ids, ...b }) => ({ ...b, workouts: ids.size }));
  }
}
