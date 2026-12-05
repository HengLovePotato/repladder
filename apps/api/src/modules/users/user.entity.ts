import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('users')
@Check('CHK_users_weekly_goal', '"weekly_goal" BETWEEN 1 AND 14')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Stored lower-cased; uniqueness is enforced by the database. */
  @Column({ type: 'varchar', length: 254, unique: true })
  email: string;

  /** bcrypt hash; never selected unless explicitly requested. */
  @Column({ name: 'password_hash', type: 'varchar', length: 100, select: false })
  passwordHash: string;

  @Column({ name: 'display_name', type: 'varchar', length: 60 })
  displayName: string;

  /** Target number of completed workouts per week, used for streaks. */
  @Column({ name: 'weekly_goal', type: 'smallint', default: 3 })
  weeklyGoal: number;

  /** IANA time zone used to bucket workouts into the user's local weeks. */
  @Column({ type: 'varchar', length: 64, default: 'UTC' })
  timezone: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
