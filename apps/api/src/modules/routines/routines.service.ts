import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { ExerciseDto } from '../exercises/dto/exercise.dto';
import { ExercisesService } from '../exercises/exercises.service';
import { ProgressionService } from '../progression/progression.service';
import { NextSessionDto, RoutineDto, SaveRoutineDto } from './dto/routine.dto';
import { RoutineExercise } from './routine-exercise.entity';
import { Routine } from './routine.entity';

@Injectable()
export class RoutinesService {
  constructor(
    @InjectRepository(Routine) private readonly routines: Repository<Routine>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly exercises: ExercisesService,
    private readonly progression: ProgressionService,
  ) {}

  async list(userId: string): Promise<RoutineDto[]> {
    const routines = await this.routines.find({
      where: { ownerId: userId },
      relations: { exercises: { exercise: true } },
      order: { name: 'ASC' },
    });
    const last = await this.lastPerformed(userId);
    return routines.map((r) => RoutineDto.from(r, last.get(r.id) ?? null));
  }

  async get(userId: string, id: string): Promise<RoutineDto> {
    const routine = await this.findOwned(userId, id);
    const last = await this.lastPerformed(userId, id);
    return RoutineDto.from(routine, last.get(id) ?? null);
  }

  async findOwned(userId: string, id: string, manager?: EntityManager): Promise<Routine> {
    const repo = manager ? manager.getRepository(Routine) : this.routines;
    const routine = await repo.findOne({
      where: { id, ownerId: userId },
      relations: { exercises: { exercise: true } },
    });
    if (!routine) throw new NotFoundException('Routine not found');
    return routine;
  }

  async create(userId: string, dto: SaveRoutineDto): Promise<RoutineDto> {
    await this.validate(userId, dto);
    const id = await this.dataSource.transaction(async (tx) => {
      const routine = await tx.getRepository(Routine).save(
        tx.getRepository(Routine).create({
          ownerId: userId,
          name: dto.name.trim(),
          notes: dto.notes?.trim() || null,
        }),
      );
      await this.writeExercises(tx, routine.id, dto);
      return routine.id;
    });
    return this.get(userId, id);
  }

  /** Replaces the name, notes and the full ordered exercise list. */
  async update(userId: string, id: string, dto: SaveRoutineDto): Promise<RoutineDto> {
    await this.validate(userId, dto, id);
    await this.dataSource.transaction(async (tx) => {
      const routine = await this.findOwned(userId, id, tx);
      routine.name = dto.name.trim();
      routine.notes = dto.notes?.trim() || null;
      await tx
        .getRepository(Routine)
        .save({ id: routine.id, name: routine.name, notes: routine.notes });
      await tx.getRepository(RoutineExercise).delete({ routineId: id });
      await this.writeExercises(tx, id, dto);
    });
    return this.get(userId, id);
  }

  /** Past workouts keep their data; their routine link is cleared. */
  async remove(userId: string, id: string): Promise<void> {
    const routine = await this.findOwned(userId, id);
    await this.routines.remove(routine);
  }

  /** What the next session of this routine should look like, without starting it. */
  async nextSession(userId: string, id: string): Promise<NextSessionDto> {
    const routine = await this.findOwned(userId, id);
    const slots = [...routine.exercises].sort((a, b) => a.position - b.position);
    const suggestions = await this.progression.suggestMany(
      userId,
      slots.map((s) => ({ exerciseId: s.exerciseId, rule: s })),
    );
    return {
      routineId: routine.id,
      routineName: routine.name,
      exercises: slots.map((slot, i) => ({
        routineExerciseId: slot.id,
        exercise: ExerciseDto.from(slot.exercise!),
        targetSets: slot.targetSets,
        repMin: slot.repMin,
        repMax: slot.repMax,
        restSeconds: slot.restSeconds,
        suggestion: suggestions[i],
      })),
    };
  }

  private async validate(userId: string, dto: SaveRoutineDto, currentId?: string): Promise<void> {
    dto.exercises.forEach((e, i) => {
      if (e.repMin > e.repMax) {
        throw new BadRequestException(`exercises[${i}]: repMin must not exceed repMax`);
      }
    });
    await this.exercises.assertAllVisible(
      userId,
      dto.exercises.map((e) => e.exerciseId),
    );
    const clash = await this.routines
      .createQueryBuilder('r')
      .where('r.owner_id = :userId', { userId })
      .andWhere('lower(r.name) = lower(:name)', { name: dto.name.trim() })
      .andWhere(currentId ? 'r.id <> :currentId' : '1=1', { currentId })
      .getExists();
    if (clash) throw new ConflictException(`You already have a routine named "${dto.name.trim()}"`);
  }

  private async writeExercises(tx: EntityManager, routineId: string, dto: SaveRoutineDto) {
    const repo = tx.getRepository(RoutineExercise);
    await repo.save(
      dto.exercises.map((e, position) =>
        repo.create({
          routineId,
          exerciseId: e.exerciseId,
          position,
          targetSets: e.targetSets,
          repMin: e.repMin,
          repMax: e.repMax,
          incrementKg: e.incrementKg,
          startWeightKg: e.startWeightKg,
          restSeconds: e.restSeconds ?? 90,
        }),
      ),
    );
  }

  private async lastPerformed(userId: string, routineId?: string): Promise<Map<string, Date>> {
    const rows: Array<{ routine_id: string; last: Date }> = await this.dataSource.query(
      `SELECT routine_id, max(finished_at) AS last
         FROM workouts
        WHERE owner_id = $1 AND status = 'COMPLETED' AND routine_id IS NOT NULL
          AND ($2::uuid IS NULL OR routine_id = $2::uuid)
        GROUP BY routine_id`,
      [userId, routineId ?? null],
    );
    return new Map(rows.map((r) => [r.routine_id, r.last]));
  }
}
