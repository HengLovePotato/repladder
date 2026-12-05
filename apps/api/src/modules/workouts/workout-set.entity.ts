import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { numericTransformer } from '../../common/utils/numeric.transformer';
import { WorkoutExercise } from './workout-exercise.entity';

/** A single set. Only sets marked `completed` count towards history, PRs and stats. */
@Entity('workout_sets')
@Index('IDX_workout_sets_number', ['workoutExerciseId', 'setNumber'], { unique: true })
@Check(
  'CHK_workout_sets_weight',
  '"weight_kg" IS NULL OR ("weight_kg" >= 0 AND "weight_kg" <= 1000)',
)
@Check('CHK_workout_sets_reps', '"reps" IS NULL OR ("reps" >= 0 AND "reps" <= 100)')
@Check('CHK_workout_sets_rpe', '"rpe" IS NULL OR ("rpe" >= 1 AND "rpe" <= 10)')
@Check(
  'CHK_workout_sets_completed_has_values',
  'NOT "completed" OR ("weight_kg" IS NOT NULL AND "reps" IS NOT NULL)',
)
export class WorkoutSet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workout_exercise_id', type: 'uuid' })
  workoutExerciseId: string;

  @ManyToOne(() => WorkoutExercise, (we) => we.sets, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workout_exercise_id' })
  workoutExercise?: WorkoutExercise;

  @Column({ name: 'set_number', type: 'smallint' })
  setNumber: number;

  @Column({ name: 'target_reps', type: 'smallint', nullable: true })
  targetReps: number | null;

  @Column({
    name: 'target_weight_kg',
    type: 'numeric',
    precision: 6,
    scale: 2,
    nullable: true,
    transformer: numericTransformer,
  })
  targetWeightKg: number | null;

  @Column({
    name: 'weight_kg',
    type: 'numeric',
    precision: 6,
    scale: 2,
    nullable: true,
    transformer: numericTransformer,
  })
  weightKg: number | null;

  @Column({ type: 'smallint', nullable: true })
  reps: number | null;

  @Column({
    type: 'numeric',
    precision: 3,
    scale: 1,
    nullable: true,
    transformer: numericTransformer,
  })
  rpe: number | null;

  @Column({ type: 'boolean', default: false })
  completed: boolean;

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt: Date | null;
}
