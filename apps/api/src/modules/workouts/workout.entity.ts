import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Routine } from '../routines/routine.entity';
import { User } from '../users/user.entity';
import { WorkoutExercise } from './workout-exercise.entity';

export enum WorkoutStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  DISCARDED = 'DISCARDED',
}

/** One training session. See workout-state.ts for the allowed transitions. */
@Entity('workouts')
@Index('IDX_workouts_owner_started', ['ownerId', 'startedAt'])
@Index('UQ_workouts_one_active_per_user', ['ownerId'], {
  unique: true,
  where: `"status" = 'IN_PROGRESS'`,
})
@Check(
  'CHK_workouts_finished_matches_status',
  `("status" = 'IN_PROGRESS') = ("finished_at" IS NULL)`,
)
export class Workout {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @Column({ name: 'routine_id', type: 'uuid', nullable: true })
  routineId: string | null;

  @ManyToOne(() => Routine, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'routine_id' })
  routine?: Routine | null;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({
    type: 'enum',
    enum: WorkoutStatus,
    enumName: 'workout_status',
    default: WorkoutStatus.IN_PROGRESS,
  })
  status: WorkoutStatus;

  @Column({ name: 'started_at', type: 'timestamptz', default: () => 'now()' })
  startedAt: Date;

  @Column({ name: 'finished_at', type: 'timestamptz', nullable: true })
  finishedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => WorkoutExercise, (we) => we.workout, { cascade: ['insert'] })
  exercises: WorkoutExercise[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
