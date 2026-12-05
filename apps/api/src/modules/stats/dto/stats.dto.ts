import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class StatsSummaryDto {
  weeklyGoal: number;
  /** Completed workouts in the current week (user's time zone, Monday start). */
  thisWeek: number;
  streakWeeks: number;
  currentWeekMet: boolean;
  totalWorkouts: number;
  volumeLast7DaysKg: number;
  lastWorkoutAt: Date | null;
}

export class WeeklyVolumeDto {
  /** Monday of the week, YYYY-MM-DD. */
  weekStart: string;
  workouts: number;
  volumeKg: number;
  /** Volume per muscle group (kg), only groups that were trained. */
  byMuscle: Record<string, number>;
}

export class WeeklyVolumeQueryDto {
  /** Number of weeks to return, including the current one (default 8). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(26)
  weeks?: number;
}
