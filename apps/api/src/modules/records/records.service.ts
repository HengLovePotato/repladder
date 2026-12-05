import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { PersonalRecordDto } from './dto/record.dto';
import { PersonalRecord } from './personal-record.entity';
import { Bests, detectRecords, E1RM_MAX_REPS, SetPerformance } from './records.logic';

@Injectable()
export class RecordsService {
  constructor(
    @InjectRepository(PersonalRecord) private readonly records: Repository<PersonalRecord>,
  ) {}

  async recent(userId: string, limit = 10): Promise<PersonalRecordDto[]> {
    const rows = await this.records.find({
      where: { ownerId: userId },
      relations: { exercise: true },
      order: { achievedAt: 'DESC', type: 'ASC' },
      take: limit,
    });
    return rows.map(PersonalRecordDto.from);
  }

  async forWorkout(
    workoutId: string,
    manager: EntityManager = this.records.manager,
  ): Promise<PersonalRecordDto[]> {
    const rows = await manager.getRepository(PersonalRecord).find({
      where: { workoutId },
      relations: { exercise: true },
      order: { type: 'ASC' },
    });
    return rows.map(PersonalRecordDto.from);
  }

  /**
   * All-time bests per exercise from completed workouts, excluding one workout
   * (the one being completed). Exercises with no history are absent from the map.
   */
  async bestsBefore(
    manager: EntityManager,
    userId: string,
    exerciseIds: string[],
    excludeWorkoutId: string,
  ): Promise<Map<string, Bests>> {
    const rows: Array<{
      exercise_id: string;
      max_weight: string | null;
      best_e1rm: string | null;
      best_volume: string | null;
    }> = await manager.query(
      `WITH sets AS (
         SELECT we.exercise_id, w.id AS workout_id, s.weight_kg, s.reps
           FROM workouts w
           JOIN workout_exercises we ON we.workout_id = w.id
           JOIN workout_sets s ON s.workout_exercise_id = we.id AND s.completed
          WHERE w.owner_id = $1 AND w.status = 'COMPLETED' AND w.id <> $3
            AND we.exercise_id = ANY($2::uuid[])
       ), per_session AS (
         SELECT exercise_id, workout_id, sum(weight_kg * reps) AS volume
           FROM sets GROUP BY exercise_id, workout_id
       )
       SELECT s.exercise_id,
              max(s.weight_kg) FILTER (WHERE s.reps >= 1 AND s.weight_kg > 0) AS max_weight,
              max(CASE WHEN s.reps = 1 THEN s.weight_kg
                       ELSE round(s.weight_kg * (1 + s.reps / 30.0), 1) END)
                FILTER (WHERE s.weight_kg > 0 AND s.reps BETWEEN 1 AND $4) AS best_e1rm,
              (SELECT max(p.volume) FROM per_session p
                WHERE p.exercise_id = s.exercise_id) AS best_volume
         FROM sets s
        GROUP BY s.exercise_id`,
      [userId, [...new Set(exerciseIds)], excludeWorkoutId, E1RM_MAX_REPS],
    );

    const num = (v: string | null) => (v === null ? null : Number(v));
    return new Map(
      rows.map((r) => [
        r.exercise_id,
        {
          maxWeightKg: num(r.max_weight),
          bestE1rmKg: num(r.best_e1rm),
          bestSessionVolumeKg: num(r.best_volume),
        },
      ]),
    );
  }

  /** Writes a record row for every best the workout beat. Call inside the completion transaction. */
  async recordWorkout(
    manager: EntityManager,
    userId: string,
    workoutId: string,
    achievedAt: Date,
    setsByExercise: Map<string, SetPerformance[]>,
  ): Promise<number> {
    const bests = await this.bestsBefore(manager, userId, [...setsByExercise.keys()], workoutId);
    const repo = manager.getRepository(PersonalRecord);
    const rows: PersonalRecord[] = [];

    for (const [exerciseId, sets] of setsByExercise) {
      const previous = bests.get(exerciseId) ?? {
        maxWeightKg: null,
        bestE1rmKg: null,
        bestSessionVolumeKg: null,
      };
      for (const candidate of detectRecords(sets, previous)) {
        rows.push(
          repo.create({ ...candidate, ownerId: userId, exerciseId, workoutId, achievedAt }),
        );
      }
    }

    if (rows.length) await repo.save(rows);
    return rows.length;
  }
}
