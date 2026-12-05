import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { ExercisesService } from '../exercises/exercises.service';
import { ProgressionService } from '../progression/progression.service';
import { RecordsService } from '../records/records.service';
import { SetPerformance } from '../records/records.logic';
import { RoutinesService } from '../routines/routines.service';
import {
  ActiveWorkoutDto,
  AddSetDto,
  AddWorkoutExerciseDto,
  StartWorkoutDto,
  UpdateSetDto,
  UpdateWorkoutDto,
  WorkoutDto,
  WorkoutListDto,
  WorkoutQueryDto,
} from './dto/workout.dto';
import { WorkoutExercise } from './workout-exercise.entity';
import { WorkoutSet } from './workout-set.entity';
import { assertEditable, assertTransition } from './workout-state';
import { Workout, WorkoutStatus } from './workout.entity';

const DEFAULT_AD_HOC_SETS = 3;

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(Workout) private readonly workouts: Repository<Workout>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly routines: RoutinesService,
    private readonly exercises: ExercisesService,
    private readonly progression: ProgressionService,
    private readonly records: RecordsService,
  ) {}

  // ---------------------------------------------------------------- queries

  async list(userId: string, query: WorkoutQueryDto): Promise<WorkoutListDto> {
    const limit = query.limit ?? 20;
    const offset = query.offset ?? 0;
    // Only the status cast differs; values are always bound as parameters.
    const statusFilter = query.status
      ? `w.status = $2::workout_status`
      : `w.status <> 'DISCARDED' AND $2::text IS NULL`;
    const filterParams = [userId, query.status ?? null];

    const items: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT w.id, w.name, w.status, w.routine_id, w.started_at, w.finished_at,
              (SELECT count(*) FROM workout_exercises we WHERE we.workout_id = w.id)::int
                AS exercise_count,
              coalesce(agg.completed_sets, 0)::int AS completed_sets,
              coalesce(agg.volume, 0) AS volume,
              (SELECT count(*) FROM personal_records pr WHERE pr.workout_id = w.id)::int
                AS record_count
         FROM workouts w
         LEFT JOIN LATERAL (
           SELECT count(*) AS completed_sets, sum(s.weight_kg * s.reps) AS volume
             FROM workout_exercises we
             JOIN workout_sets s ON s.workout_exercise_id = we.id AND s.completed
            WHERE we.workout_id = w.id
         ) agg ON true
        WHERE w.owner_id = $1 AND ${statusFilter}
        ORDER BY w.started_at DESC
        LIMIT $3 OFFSET $4`,
      [...filterParams, limit, offset],
    );
    const [{ total }] = await this.dataSource.query(
      `SELECT count(*)::int AS total FROM workouts w WHERE w.owner_id = $1 AND ${statusFilter}`,
      filterParams,
    );

    return {
      total,
      items: items.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        status: r.status as WorkoutStatus,
        routineId: (r.routine_id as string) ?? null,
        startedAt: r.started_at as Date,
        finishedAt: (r.finished_at as Date) ?? null,
        exerciseCount: r.exercise_count as number,
        completedSets: r.completed_sets as number,
        volumeKg: Number(r.volume),
        recordCount: r.record_count as number,
      })),
    };
  }

  async get(userId: string, id: string): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    return WorkoutDto.from(workout, await this.records.forWorkout(id));
  }

  async active(userId: string): Promise<ActiveWorkoutDto> {
    const found = await this.workouts.findOne({
      where: { ownerId: userId, status: WorkoutStatus.IN_PROGRESS },
      select: { id: true },
    });
    return { workout: found ? await this.get(userId, found.id) : null };
  }

  // ---------------------------------------------------------------- lifecycle

  /**
   * Starts a workout. From a routine, every slot gets its target sets pre-filled
   * with the double-progression suggestion so the lifter only has to tick sets off.
   */
  async start(userId: string, dto: StartWorkoutDto): Promise<WorkoutDto> {
    if (!dto.routineId && !dto.name) {
      throw new BadRequestException('Provide a routineId or a name for a freestyle workout');
    }
    await this.assertNoActive(userId);

    const id = await this.dataSource.transaction(async (tx) => {
      const workoutRepo = tx.getRepository(Workout);
      if (!dto.routineId) {
        const saved = await workoutRepo.save(
          workoutRepo.create({ ownerId: userId, name: dto.name!.trim(), exercises: [] }),
        );
        return saved.id;
      }

      const routine = await this.routines.findOwned(userId, dto.routineId, tx);
      const slots = [...routine.exercises].sort((a, b) => a.position - b.position);
      const suggestions = await this.progression.suggestMany(
        userId,
        slots.map((s) => ({ exerciseId: s.exerciseId, rule: s })),
        tx,
      );

      const workout = workoutRepo.create({
        ownerId: userId,
        routineId: routine.id,
        name: dto.name?.trim() || routine.name,
        exercises: slots.map((slot, i) => {
          const suggestion = suggestions[i];
          return tx.getRepository(WorkoutExercise).create({
            exerciseId: slot.exerciseId,
            position: i,
            repMin: slot.repMin,
            repMax: slot.repMax,
            incrementKg: slot.incrementKg,
            restSeconds: slot.restSeconds,
            suggestionReason: suggestion.reason,
            suggestionNote: suggestion.note,
            sets: Array.from({ length: slot.targetSets }, (_, n) =>
              tx.getRepository(WorkoutSet).create({
                setNumber: n + 1,
                targetReps: suggestion.reps,
                targetWeightKg: suggestion.weightKg,
                weightKg: suggestion.weightKg,
                reps: suggestion.reps,
              }),
            ),
          });
        }),
      });
      return (await workoutRepo.save(workout)).id;
    });

    return this.get(userId, id);
  }

  async update(userId: string, id: string, dto: UpdateWorkoutDto): Promise<WorkoutDto> {
    const workout = await this.findOwned(userId, id);
    if (dto.name !== undefined) workout.name = dto.name.trim();
    if (dto.notes !== undefined) workout.notes = dto.notes.trim() || null;
    await this.workouts.save({ id: workout.id, name: workout.name, notes: workout.notes });
    return this.get(userId, id);
  }

  /**
   * Finishes a workout: drops sets that were never ticked off (and exercises left
   * empty), stamps the finish time and records any new personal bests, atomically.
   */
  async complete(userId: string, id: string): Promise<WorkoutDto> {
    await this.dataSource.transaction(async (tx) => {
      const workout = await this.load(userId, id, tx, true);
      assertTransition(workout.status, WorkoutStatus.COMPLETED);

      const setsByExercise = new Map<string, SetPerformance[]>();
      const emptyExercises: string[] = [];
      const pendingSets: string[] = [];
      for (const we of workout.exercises) {
        const done = we.sets.filter((s) => s.completed);
        pendingSets.push(...we.sets.filter((s) => !s.completed).map((s) => s.id));
        if (!done.length) {
          emptyExercises.push(we.id);
          continue;
        }
        const list = setsByExercise.get(we.exerciseId) ?? [];
        list.push(...done.map((s) => ({ weightKg: s.weightKg!, reps: s.reps! })));
        setsByExercise.set(we.exerciseId, list);
      }

      if (!setsByExercise.size) {
        throw new UnprocessableEntityException(
          'Complete at least one set before finishing, or discard the workout',
        );
      }

      if (pendingSets.length) await tx.getRepository(WorkoutSet).delete({ id: In(pendingSets) });
      if (emptyExercises.length) {
        await tx.getRepository(WorkoutExercise).delete({ id: In(emptyExercises) });
      }

      const finishedAt = new Date();
      await tx
        .getRepository(Workout)
        .update({ id }, { status: WorkoutStatus.COMPLETED, finishedAt });
      await this.records.recordWorkout(tx, userId, id, finishedAt, setsByExercise);
    });
    return this.get(userId, id);
  }

  async discard(userId: string, id: string): Promise<WorkoutDto> {
    const workout = await this.findOwned(userId, id);
    assertTransition(workout.status, WorkoutStatus.DISCARDED);
    await this.workouts.update({ id }, { status: WorkoutStatus.DISCARDED, finishedAt: new Date() });
    return this.get(userId, id);
  }

  /** Permanently deletes a workout with its sets and the records it set. */
  async remove(userId: string, id: string): Promise<void> {
    const workout = await this.findOwned(userId, id);
    await this.workouts.delete({ id: workout.id });
  }

  // ---------------------------------------------------------------- exercises & sets

  async addExercise(userId: string, id: string, dto: AddWorkoutExerciseDto): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    assertEditable(workout.status);
    await this.exercises.findVisible(userId, dto.exerciseId);

    const history = await this.progression.history(userId, [dto.exerciseId]);
    const last = history.get(dto.exerciseId)?.[0];
    const top = last ? Math.max(...last.sets.map((s) => s.weightKg)) : null;
    const topReps = last
      ? Math.max(...last.sets.filter((s) => s.weightKg === top).map((s) => s.reps))
      : null;
    const position = Math.max(-1, ...workout.exercises.map((e) => e.position)) + 1;
    const count = dto.sets ?? DEFAULT_AD_HOC_SETS;

    const repo = this.dataSource.getRepository(WorkoutExercise);
    await repo.save(
      repo.create({
        workoutId: id,
        exerciseId: dto.exerciseId,
        position,
        suggestionNote: last
          ? `Last time: ${last.sets.length} sets, top set ${top} kg × ${topReps}`
          : null,
        sets: Array.from({ length: count }, (_, n) =>
          this.dataSource.getRepository(WorkoutSet).create({
            setNumber: n + 1,
            weightKg: top,
            reps: topReps,
          }),
        ),
      }),
    );
    return this.get(userId, id);
  }

  async removeExercise(userId: string, id: string, workoutExerciseId: string): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    assertEditable(workout.status);
    this.findExercise(workout, workoutExerciseId);
    await this.dataSource.getRepository(WorkoutExercise).delete({ id: workoutExerciseId });
    return this.get(userId, id);
  }

  /** Appends a set, copying the previous set's weight, reps and targets unless given. */
  async addSet(
    userId: string,
    id: string,
    workoutExerciseId: string,
    dto: AddSetDto,
  ): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    assertEditable(workout.status);
    const we = this.findExercise(workout, workoutExerciseId);
    if (we.sets.length >= 20) throw new ConflictException('An exercise can have at most 20 sets');

    const previous = [...we.sets].sort((a, b) => b.setNumber - a.setNumber)[0];
    const repo = this.dataSource.getRepository(WorkoutSet);
    await repo.save(
      repo.create({
        workoutExerciseId,
        setNumber: (previous?.setNumber ?? 0) + 1,
        targetReps: previous?.targetReps ?? null,
        targetWeightKg: previous?.targetWeightKg ?? null,
        weightKg: dto.weightKg ?? previous?.weightKg ?? null,
        reps: dto.reps ?? previous?.reps ?? null,
      }),
    );
    return this.get(userId, id);
  }

  async updateSet(
    userId: string,
    id: string,
    setId: string,
    dto: UpdateSetDto,
  ): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    assertEditable(workout.status);
    const set = this.findSet(workout, setId);

    if (dto.weightKg !== undefined) set.weightKg = dto.weightKg;
    if (dto.reps !== undefined) set.reps = dto.reps;
    if (dto.rpe !== undefined) set.rpe = dto.rpe;
    if (dto.completed !== undefined) {
      set.completed = dto.completed;
      set.completedAt = dto.completed ? (set.completedAt ?? new Date()) : null;
    }
    if (set.completed && (set.weightKg === null || set.reps === null)) {
      throw new BadRequestException('Enter both weight and reps before completing a set');
    }

    await this.dataSource.getRepository(WorkoutSet).update(
      { id: set.id },
      {
        weightKg: set.weightKg,
        reps: set.reps,
        rpe: set.rpe,
        completed: set.completed,
        completedAt: set.completedAt,
      },
    );
    return this.get(userId, id);
  }

  async removeSet(userId: string, id: string, setId: string): Promise<WorkoutDto> {
    const workout = await this.load(userId, id);
    assertEditable(workout.status);
    this.findSet(workout, setId);
    await this.dataSource.getRepository(WorkoutSet).delete({ id: setId });
    return this.get(userId, id);
  }

  // ---------------------------------------------------------------- helpers

  private async assertNoActive(userId: string): Promise<void> {
    const active = await this.workouts.exists({
      where: { ownerId: userId, status: WorkoutStatus.IN_PROGRESS },
    });
    if (active) {
      throw new ConflictException('Finish or discard your current workout before starting another');
    }
  }

  private async findOwned(userId: string, id: string): Promise<Workout> {
    const workout = await this.workouts.findOneBy({ id, ownerId: userId });
    if (!workout) throw new NotFoundException('Workout not found');
    return workout;
  }

  /** Loads a workout with exercises and sets; optionally row-locks it inside a transaction. */
  private async load(
    userId: string,
    id: string,
    manager: EntityManager = this.dataSource.manager,
    lock = false,
  ): Promise<Workout> {
    const repo = manager.getRepository(Workout);
    if (lock) {
      const locked = await repo
        .createQueryBuilder('w')
        .setLock('pessimistic_write')
        .where('w.id = :id AND w.owner_id = :userId', { id, userId })
        .getOne();
      if (!locked) throw new NotFoundException('Workout not found');
    }
    const workout = await repo.findOne({
      where: { id, ownerId: userId },
      relations: { exercises: { exercise: true, sets: true } },
    });
    if (!workout) throw new NotFoundException('Workout not found');
    return workout;
  }

  private findExercise(workout: Workout, workoutExerciseId: string): WorkoutExercise {
    const we = workout.exercises.find((e) => e.id === workoutExerciseId);
    if (!we) throw new NotFoundException('Exercise not found in this workout');
    return we;
  }

  private findSet(workout: Workout, setId: string): WorkoutSet {
    for (const we of workout.exercises) {
      const set = we.sets.find((s) => s.id === setId);
      if (set) return set;
    }
    throw new NotFoundException('Set not found in this workout');
  }
}
