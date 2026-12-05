import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ExerciseDto } from '../../exercises/dto/exercise.dto';
import { SuggestionReason } from '../../workouts/workout-exercise.entity';
import { RoutineExercise } from '../routine-exercise.entity';
import { Routine } from '../routine.entity';

export class RoutineExerciseInputDto {
  @IsUUID()
  exerciseId: string;

  @IsInt()
  @Min(1)
  @Max(10)
  targetSets: number;

  @IsInt()
  @Min(1)
  @Max(50)
  repMin: number;

  @IsInt()
  @Min(1)
  @Max(50)
  repMax: number;

  /** Weight added when every set reaches repMax, in kg. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.25)
  @Max(50)
  incrementKg: number;

  /** Weight for the very first session, in kg. */
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  startWeightKg: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(900)
  restSeconds?: number;
}

export class SaveRoutineDto {
  @IsString()
  @Length(1, 80)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;

  /** Ordered list; position follows array order. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => RoutineExerciseInputDto)
  exercises: RoutineExerciseInputDto[];
}

export class RoutineExerciseDto {
  id: string;
  position: number;
  exercise: ExerciseDto;
  targetSets: number;
  repMin: number;
  repMax: number;
  incrementKg: number;
  startWeightKg: number;
  restSeconds: number;

  static from(re: RoutineExercise): RoutineExerciseDto {
    return {
      id: re.id,
      position: re.position,
      exercise: ExerciseDto.from(re.exercise!),
      targetSets: re.targetSets,
      repMin: re.repMin,
      repMax: re.repMax,
      incrementKg: re.incrementKg,
      startWeightKg: re.startWeightKg,
      restSeconds: re.restSeconds,
    };
  }
}

export class RoutineDto {
  id: string;
  name: string;
  notes: string | null;
  exercises: RoutineExerciseDto[];
  lastPerformedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;

  static from(r: Routine, lastPerformedAt: Date | null = null): RoutineDto {
    return {
      id: r.id,
      name: r.name,
      notes: r.notes,
      exercises: [...(r.exercises ?? [])]
        .sort((a, b) => a.position - b.position)
        .map(RoutineExerciseDto.from),
      lastPerformedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }
}

export class SuggestionDto {
  weightKg: number;
  reps: number;
  reason: SuggestionReason;
  note: string;
}

export class NextSessionExerciseDto {
  routineExerciseId: string;
  exercise: ExerciseDto;
  targetSets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  suggestion: SuggestionDto;
}

export class NextSessionDto {
  routineId: string;
  routineName: string;
  exercises: NextSessionExerciseDto[];
}
