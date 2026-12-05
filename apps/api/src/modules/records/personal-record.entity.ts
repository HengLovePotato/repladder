import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { numericTransformer } from '../../common/utils/numeric.transformer';
import { Exercise } from '../exercises/exercise.entity';
import { User } from '../users/user.entity';
import { Workout } from '../workouts/workout.entity';

export enum RecordType {
  /** Heaviest weight lifted for at least one rep. */
  MAX_WEIGHT = 'MAX_WEIGHT',
  /** Best estimated one-rep max (Epley) from sets of 1–12 reps. */
  EST_1RM = 'EST_1RM',
  /** Most total weight (weight × reps) moved for the exercise in one workout. */
  SESSION_VOLUME = 'SESSION_VOLUME',
}

/**
 * An append-only log of personal records, written when a workout is completed
 * and beats the best value from all earlier completed workouts.
 */
@Entity('personal_records')
@Index('IDX_personal_records_owner_exercise', ['ownerId', 'exerciseId', 'type'])
@Index('IDX_personal_records_owner_achieved', ['ownerId', 'achievedAt'])
export class PersonalRecord {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @Column({ name: 'exercise_id', type: 'uuid' })
  exerciseId: string;

  @ManyToOne(() => Exercise, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'exercise_id' })
  exercise?: Exercise;

  @Column({ name: 'workout_id', type: 'uuid' })
  workoutId: string;

  @ManyToOne(() => Workout, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workout_id' })
  workout?: Workout;

  @Column({ type: 'enum', enum: RecordType, enumName: 'record_type' })
  type: RecordType;

  @Column({ type: 'numeric', precision: 9, scale: 2, transformer: numericTransformer })
  value: number;

  @Column({
    name: 'previous_value',
    type: 'numeric',
    precision: 9,
    scale: 2,
    transformer: numericTransformer,
  })
  previousValue: number;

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

  @Column({ name: 'achieved_at', type: 'timestamptz' })
  achievedAt: Date;
}
