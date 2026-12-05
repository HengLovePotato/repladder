import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { PersonalRecord, RecordType } from '../personal-record.entity';

export class RecordExerciseRefDto {
  id: string;
  name: string;
}

export class PersonalRecordDto {
  id: string;
  type: RecordType;
  value: number;
  previousValue: number;
  weightKg: number | null;
  reps: number | null;
  achievedAt: Date;
  workoutId: string;
  exercise: RecordExerciseRefDto;

  static from(r: PersonalRecord): PersonalRecordDto {
    return {
      id: r.id,
      type: r.type,
      value: r.value,
      previousValue: r.previousValue,
      weightKg: r.weightKg,
      reps: r.reps,
      achievedAt: r.achievedAt,
      workoutId: r.workoutId,
      exercise: { id: r.exerciseId, name: r.exercise?.name ?? '' },
    };
  }
}

export class RecordQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
