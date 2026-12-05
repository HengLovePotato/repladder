import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, IsNull, Repository } from 'typeorm';
import { round2 } from '../../common/utils/numeric.transformer';
import { estimateOneRepMax } from '../records/records.logic';
import {
  CreateExerciseDto,
  ExerciseDto,
  ExerciseProgressDto,
  ExerciseQueryDto,
  ProgressSessionDto,
  UpdateExerciseDto,
} from './dto/exercise.dto';
import { Exercise } from './exercise.entity';

@Injectable()
export class ExercisesService {
  constructor(@InjectRepository(Exercise) private readonly exercises: Repository<Exercise>) {}

  async list(userId: string, query: ExerciseQueryDto): Promise<ExerciseDto[]> {
    const qb = this.exercises
      .createQueryBuilder('e')
      .where(new Brackets((w) => w.where('e.owner_id IS NULL').orWhere('e.owner_id = :userId')))
      .setParameter('userId', userId)
      .orderBy('e.name', 'ASC');
    if (query.search) {
      qb.andWhere('e.name ILIKE :search', { search: `%${escapeLike(query.search)}%` });
    }
    if (query.muscleGroup) qb.andWhere('e.muscle_group = :mg', { mg: query.muscleGroup });
    return (await qb.getMany()).map(ExerciseDto.from);
  }

  /** Built-in exercises or the user's own; anything else is reported as not found. */
  async findVisible(userId: string, id: string): Promise<Exercise> {
    const exercise = await this.exercises.findOne({
      where: [
        { id, ownerId: IsNull() },
        { id, ownerId: userId },
      ],
    });
    if (!exercise) throw new NotFoundException('Exercise not found');
    return exercise;
  }

  /** Throws 400 unless every id is visible to the user. */
  async assertAllVisible(userId: string, ids: string[]): Promise<void> {
    const unique = [...new Set(ids)];
    const found = await this.exercises.count({
      where: [
        { id: In(unique), ownerId: IsNull() },
        { id: In(unique), ownerId: userId },
      ],
    });
    if (found !== unique.length) {
      throw new BadRequestException('One or more exercises do not exist');
    }
  }

  async create(userId: string, dto: CreateExerciseDto): Promise<ExerciseDto> {
    await this.assertNameFree(userId, dto.name);
    const saved = await this.exercises.save(
      this.exercises.create({ ...dto, name: dto.name.trim(), ownerId: userId }),
    );
    return ExerciseDto.from(saved);
  }

  async update(userId: string, id: string, dto: UpdateExerciseDto): Promise<ExerciseDto> {
    const exercise = await this.findOwned(userId, id);
    if (dto.name !== undefined && dto.name.trim().toLowerCase() !== exercise.name.toLowerCase()) {
      await this.assertNameFree(userId, dto.name);
      exercise.name = dto.name.trim();
    }
    if (dto.muscleGroup) exercise.muscleGroup = dto.muscleGroup;
    if (dto.equipment) exercise.equipment = dto.equipment;
    return ExerciseDto.from(await this.exercises.save(exercise));
  }

  async remove(userId: string, id: string): Promise<void> {
    const exercise = await this.findOwned(userId, id);
    const [{ used }] = await this.exercises.query(
      `SELECT (EXISTS (SELECT 1 FROM routine_exercises WHERE exercise_id = $1)
            OR EXISTS (SELECT 1 FROM workout_exercises WHERE exercise_id = $1)) AS used`,
      [id],
    );
    if (used) {
      throw new ConflictException('Exercise is used in a routine or workout and cannot be deleted');
    }
    await this.exercises.remove(exercise);
  }

  /** Per-session history and all-time bests, computed from completed workouts only. */
  async progress(userId: string, id: string): Promise<ExerciseProgressDto> {
    const exercise = await this.findVisible(userId, id);
    const rows: Array<{
      workout_id: string;
      finished_at: Date;
      weight_kg: string;
      reps: number;
    }> = await this.exercises.query(
      `SELECT w.id AS workout_id, w.finished_at, s.weight_kg, s.reps
         FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         JOIN workout_sets s ON s.workout_exercise_id = we.id
        WHERE w.owner_id = $1 AND we.exercise_id = $2
          AND w.status = 'COMPLETED' AND s.completed
        ORDER BY w.finished_at ASC, s.set_number ASC`,
      [userId, id],
    );

    const byWorkout = new Map<string, ProgressSessionDto>();
    for (const row of rows) {
      const weight = Number(row.weight_kg);
      const reps = row.reps;
      let session = byWorkout.get(row.workout_id);
      if (!session) {
        session = {
          workoutId: row.workout_id,
          date: row.finished_at,
          topWeightKg: 0,
          topReps: 0,
          bestE1rmKg: 0,
          volumeKg: 0,
          sets: 0,
        };
        byWorkout.set(row.workout_id, session);
      }
      session.sets += 1;
      session.volumeKg = round2(session.volumeKg + weight * reps);
      if (
        reps >= 1 &&
        (weight > session.topWeightKg || (weight === session.topWeightKg && reps > session.topReps))
      ) {
        session.topWeightKg = weight;
        session.topReps = reps;
      }
      const e1rm = estimateOneRepMax(weight, reps);
      if (e1rm !== null && e1rm > session.bestE1rmKg) session.bestE1rmKg = e1rm;
    }

    const sessions = [...byWorkout.values()];
    const max = (values: number[]) => (values.length ? Math.max(...values) : null);
    return {
      exercise: ExerciseDto.from(exercise),
      bests: {
        maxWeightKg: max(sessions.filter((s) => s.topReps >= 1).map((s) => s.topWeightKg)),
        bestE1rmKg: max(sessions.map((s) => s.bestE1rmKg).filter((v) => v > 0)),
        bestSessionVolumeKg: max(sessions.map((s) => s.volumeKg)),
      },
      sessions: sessions.slice(-50),
    };
  }

  private async findOwned(userId: string, id: string): Promise<Exercise> {
    const exercise = await this.findVisible(userId, id);
    if (exercise.ownerId === null) {
      throw new ForbiddenException('Built-in exercises cannot be changed');
    }
    return exercise;
  }

  private async assertNameFree(userId: string, name: string): Promise<void> {
    const clash = await this.exercises
      .createQueryBuilder('e')
      .where('lower(e.name) = lower(:name)', { name: name.trim() })
      .andWhere(new Brackets((w) => w.where('e.owner_id IS NULL').orWhere('e.owner_id = :userId')))
      .setParameter('userId', userId)
      .getExists();
    if (clash) throw new ConflictException(`An exercise named "${name.trim()}" already exists`);
  }
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (c) => `\\${c}`);
}
