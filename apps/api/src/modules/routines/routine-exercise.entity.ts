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
import { Exercise } from '../exercises/exercise.entity';
import { Routine } from './routine.entity';

/**
 * One exercise slot inside a routine together with its progression rules:
 * "3 sets of 6–10 reps, add 2.5 kg once every set hits 10".
 */
@Entity('routine_exercises')
@Index('IDX_routine_exercises_position', ['routineId', 'position'], { unique: true })
@Check('CHK_routine_exercises_sets', '"target_sets" BETWEEN 1 AND 10')
@Check(
  'CHK_routine_exercises_reps',
  '"rep_min" >= 1 AND "rep_max" >= "rep_min" AND "rep_max" <= 50',
)
@Check('CHK_routine_exercises_increment', '"increment_kg" > 0 AND "increment_kg" <= 50')
@Check('CHK_routine_exercises_start', '"start_weight_kg" >= 0 AND "start_weight_kg" <= 1000')
@Check('CHK_routine_exercises_rest', '"rest_seconds" BETWEEN 0 AND 900')
export class RoutineExercise {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'routine_id', type: 'uuid' })
  routineId: string;

  @ManyToOne(() => Routine, (r) => r.exercises, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'routine_id' })
  routine?: Routine;

  @Column({ name: 'exercise_id', type: 'uuid' })
  exerciseId: string;

  @ManyToOne(() => Exercise, { onDelete: 'NO ACTION', deferrable: 'INITIALLY DEFERRED' })
  @JoinColumn({ name: 'exercise_id' })
  exercise?: Exercise;

  @Column({ type: 'smallint' })
  position: number;

  @Column({ name: 'target_sets', type: 'smallint' })
  targetSets: number;

  @Column({ name: 'rep_min', type: 'smallint' })
  repMin: number;

  @Column({ name: 'rep_max', type: 'smallint' })
  repMax: number;

  @Column({
    name: 'increment_kg',
    type: 'numeric',
    precision: 5,
    scale: 2,
    transformer: numericTransformer,
  })
  incrementKg: number;

  @Column({
    name: 'start_weight_kg',
    type: 'numeric',
    precision: 6,
    scale: 2,
    transformer: numericTransformer,
  })
  startWeightKg: number;

  @Column({ name: 'rest_seconds', type: 'smallint', default: 90 })
  restSeconds: number;
}
