import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { numericTransformer } from '../../common/utils/numeric.transformer';
import { Exercise } from '../exercises/exercise.entity';
import { Workout } from './workout.entity';
import { WorkoutSet } from './workout-set.entity';

export enum SuggestionReason {
  FIRST_SESSION = 'FIRST_SESSION',
  INCREASE = 'INCREASE',
  ADD_REPS = 'ADD_REPS',
  HOLD = 'HOLD',
  DELOAD = 'DELOAD',
}

/**
 * An exercise performed within a workout. Rep range and increment are copied
 * from the routine when the workout starts, so editing a routine later never
 * rewrites history.
 */
@Entity('workout_exercises')
@Index('IDX_workout_exercises_position', ['workoutId', 'position'], { unique: true })
@Index('IDX_workout_exercises_exercise', ['exerciseId'])
export class WorkoutExercise {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'workout_id', type: 'uuid' })
  workoutId: string;

  @ManyToOne(() => Workout, (w) => w.exercises, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workout_id' })
  workout?: Workout;

  @Column({ name: 'exercise_id', type: 'uuid' })
  exerciseId: string;

  @ManyToOne(() => Exercise, { onDelete: 'NO ACTION', deferrable: 'INITIALLY DEFERRED' })
  @JoinColumn({ name: 'exercise_id' })
  exercise?: Exercise;

  @Column({ type: 'smallint' })
  position: number;

  @Column({ name: 'rep_min', type: 'smallint', nullable: true })
  repMin: number | null;

  @Column({ name: 'rep_max', type: 'smallint', nullable: true })
  repMax: number | null;

  @Column({
    name: 'increment_kg',
    type: 'numeric',
    precision: 5,
    scale: 2,
    nullable: true,
    transformer: numericTransformer,
  })
  incrementKg: number | null;

  @Column({ name: 'rest_seconds', type: 'smallint', default: 90 })
  restSeconds: number;

  @Column({
    name: 'suggestion_reason',
    type: 'enum',
    enum: SuggestionReason,
    enumName: 'suggestion_reason',
    nullable: true,
  })
  suggestionReason: SuggestionReason | null;

  @Column({ name: 'suggestion_note', type: 'varchar', length: 200, nullable: true })
  suggestionNote: string | null;

  @OneToMany(() => WorkoutSet, (s) => s.workoutExercise, { cascade: ['insert'] })
  sets: WorkoutSet[];
}
