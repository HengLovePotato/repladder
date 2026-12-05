import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { PastSession, ProgressionRule, Suggestion, suggestNext } from './progression.logic';

/** How many earlier sessions the rules look at (the deload rule needs two). */
const HISTORY_DEPTH = 2;

/**
 * Loads training history from the database and feeds it to the pure
 * double-progression rules in progression.logic.ts.
 */
@Injectable()
export class ProgressionService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * The most recent completed sessions for each exercise, newest first.
   * Only completed sets of COMPLETED workouts are considered.
   */
  async history(
    userId: string,
    exerciseIds: string[],
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Map<string, PastSession[]>> {
    const result = new Map<string, PastSession[]>();
    if (!exerciseIds.length) return result;

    const rows: Array<{ exercise_id: string; rn: string; weight_kg: string; reps: number }> =
      await manager.query(
        `WITH ranked AS (
           SELECT we.id, we.exercise_id,
                  row_number() OVER (PARTITION BY we.exercise_id
                                     ORDER BY w.finished_at DESC, we.position DESC) AS rn
             FROM workout_exercises we
             JOIN workouts w ON w.id = we.workout_id
            WHERE w.owner_id = $1
              AND w.status = 'COMPLETED'
              AND we.exercise_id = ANY($2::uuid[])
              AND EXISTS (SELECT 1 FROM workout_sets s
                           WHERE s.workout_exercise_id = we.id AND s.completed)
         )
         SELECT r.exercise_id, r.rn, s.weight_kg, s.reps
           FROM ranked r
           JOIN workout_sets s ON s.workout_exercise_id = r.id AND s.completed
          WHERE r.rn <= $3
          ORDER BY r.exercise_id, r.rn, s.set_number`,
        [userId, [...new Set(exerciseIds)], HISTORY_DEPTH],
      );

    for (const row of rows) {
      const sessions = result.get(row.exercise_id) ?? [];
      const index = Number(row.rn) - 1;
      sessions[index] ??= { sets: [] };
      sessions[index].sets.push({ weightKg: Number(row.weight_kg), reps: row.reps });
      result.set(row.exercise_id, sessions);
    }
    return result;
  }

  async suggestMany(
    userId: string,
    slots: Array<{ exerciseId: string; rule: ProgressionRule }>,
    manager?: EntityManager,
  ): Promise<Suggestion[]> {
    const history = await this.history(
      userId,
      slots.map((s) => s.exerciseId),
      manager,
    );
    return slots.map((slot) => suggestNext(slot.rule, history.get(slot.exerciseId) ?? []));
  }
}
