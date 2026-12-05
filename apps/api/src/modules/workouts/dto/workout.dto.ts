import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ExerciseDto } from '../../exercises/dto/exercise.dto';
import { PersonalRecordDto } from '../../records/dto/record.dto';
import { SuggestionReason, WorkoutExercise } from '../workout-exercise.entity';
import { WorkoutSet } from '../workout-set.entity';
import { Workout, WorkoutStatus } from '../workout.entity';

export class StartWorkoutDto {
  /** Start from a routine; sets are pre-filled with progression suggestions. */
  @IsOptional()
  @IsUUID()
  routineId?: string;

  /** Name for an empty (freestyle) workout. Defaults to the routine name. */
  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;
}

export class UpdateWorkoutDto {
  @IsOptional()
  @IsString()
  @Length(1, 80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class WorkoutQueryDto {
  /** Filter by status. Without it, discarded workouts are hidden. */
  @IsOptional()
  @IsEnum(WorkoutStatus)
  status?: WorkoutStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}

export class AddWorkoutExerciseDto {
  @IsUUID()
  exerciseId: string;

  /** Number of empty sets to add (default 3). */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  sets?: number;
}

export class AddSetDto {
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  weightKg?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  reps?: number;
}

export class UpdateSetDto {
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  weightKg?: number | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsInt()
  @Min(0)
  @Max(100)
  reps?: number | null;

  /** Rate of perceived exertion, 1–10 in half steps. */
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(1)
  @Max(10)
  rpe?: number | null;

  @IsOptional()
  @IsBoolean()
  completed?: boolean;
}

export class WorkoutSetDto {
  id: string;
  setNumber: number;
  targetReps: number | null;
  targetWeightKg: number | null;
  weightKg: number | null;
  reps: number | null;
  rpe: number | null;
  completed: boolean;
  completedAt: Date | null;

  static from(s: WorkoutSet): WorkoutSetDto {
    return {
      id: s.id,
      setNumber: s.setNumber,
      targetReps: s.targetReps,
      targetWeightKg: s.targetWeightKg,
      weightKg: s.weightKg,
      reps: s.reps,
      rpe: s.rpe,
      completed: s.completed,
      completedAt: s.completedAt,
    };
  }
}

export class WorkoutExerciseDto {
  id: string;
  position: number;
  exercise: ExerciseDto;
  repMin: number | null;
  repMax: number | null;
  restSeconds: number;
  suggestionReason: SuggestionReason | null;
  suggestionNote: string | null;
  sets: WorkoutSetDto[];

  static from(we: WorkoutExercise): WorkoutExerciseDto {
    return {
      id: we.id,
      position: we.position,
      exercise: ExerciseDto.from(we.exercise!),
      repMin: we.repMin,
      repMax: we.repMax,
      restSeconds: we.restSeconds,
      suggestionReason: we.suggestionReason,
      suggestionNote: we.suggestionNote,
      sets: [...(we.sets ?? [])].sort((a, b) => a.setNumber - b.setNumber).map(WorkoutSetDto.from),
    };
  }
}

export class WorkoutTotalsDto {
  completedSets: number;
  volumeKg: number;
}

export class WorkoutDto {
  id: string;
  name: string;
  status: WorkoutStatus;
  routineId: string | null;
  startedAt: Date;
  finishedAt: Date | null;
  notes: string | null;
  exercises: WorkoutExerciseDto[];
  totals: WorkoutTotalsDto;
  /** Personal records set in this workout (filled once completed). */
  records: PersonalRecordDto[];

  static from(w: Workout, records: PersonalRecordDto[]): WorkoutDto {
    const exercises = [...(w.exercises ?? [])]
      .sort((a, b) => a.position - b.position)
      .map(WorkoutExerciseDto.from);
    let completedSets = 0;
    let volumeKg = 0;
    for (const e of exercises) {
      for (const s of e.sets) {
        if (s.completed) {
          completedSets += 1;
          volumeKg += (s.weightKg ?? 0) * (s.reps ?? 0);
        }
      }
    }
    return {
      id: w.id,
      name: w.name,
      status: w.status,
      routineId: w.routineId,
      startedAt: w.startedAt,
      finishedAt: w.finishedAt,
      notes: w.notes,
      exercises,
      totals: { completedSets, volumeKg: Math.round(volumeKg * 100) / 100 },
      records,
    };
  }
}

export class ActiveWorkoutDto {
  workout: WorkoutDto | null;
}

export class WorkoutSummaryDto {
  id: string;
  name: string;
  status: WorkoutStatus;
  routineId: string | null;
  startedAt: Date;
  finishedAt: Date | null;
  exerciseCount: number;
  completedSets: number;
  volumeKg: number;
  recordCount: number;
}

export class WorkoutListDto {
  items: WorkoutSummaryDto[];
  total: number;
}
