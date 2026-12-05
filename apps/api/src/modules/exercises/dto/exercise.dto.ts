import { IsEnum, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Equipment, Exercise, MuscleGroup } from '../exercise.entity';

export class CreateExerciseDto {
  @IsString()
  @Length(2, 80)
  name: string;

  @IsEnum(MuscleGroup)
  muscleGroup: MuscleGroup;

  @IsEnum(Equipment)
  equipment: Equipment;
}

export class UpdateExerciseDto {
  @IsOptional()
  @IsString()
  @Length(2, 80)
  name?: string;

  @IsOptional()
  @IsEnum(MuscleGroup)
  muscleGroup?: MuscleGroup;

  @IsOptional()
  @IsEnum(Equipment)
  equipment?: Equipment;
}

export class ExerciseQueryDto {
  /** Case-insensitive substring match on the name. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @IsEnum(MuscleGroup)
  muscleGroup?: MuscleGroup;
}

export class ExerciseDto {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  /** True for exercises the current user created. */
  custom: boolean;

  static from(e: Exercise): ExerciseDto {
    return {
      id: e.id,
      name: e.name,
      muscleGroup: e.muscleGroup,
      equipment: e.equipment,
      custom: e.ownerId !== null,
    };
  }
}

export class ProgressSessionDto {
  workoutId: string;
  date: Date;
  topWeightKg: number;
  topReps: number;
  bestE1rmKg: number;
  volumeKg: number;
  sets: number;
}

export class ExerciseBestsDto {
  maxWeightKg: number | null;
  bestE1rmKg: number | null;
  bestSessionVolumeKg: number | null;
}

export class ExerciseProgressDto {
  exercise: ExerciseDto;
  bests: ExerciseBestsDto;
  /** Oldest first, at most the 50 most recent sessions. */
  sessions: ProgressSessionDto[];
}
