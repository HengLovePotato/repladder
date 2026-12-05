import {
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
import { User } from '../users/user.entity';
import { RoutineExercise } from './routine-exercise.entity';

/** A reusable workout template, e.g. "Upper A". */
@Entity('routines')
// Unique on (owner_id, lower(name)); expression index lives in the migration.
@Index('IDX_routines_owner_name', { synchronize: false })
export class Routine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @Column({ type: 'varchar', length: 80 })
  name: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @OneToMany(() => RoutineExercise, (re) => re.routine, { cascade: ['insert'] })
  exercises: RoutineExercise[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
