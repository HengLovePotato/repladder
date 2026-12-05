import { IsInt, IsOptional, IsString, Length, Max, Min, Validate } from 'class-validator';
import { IsTimeZoneConstraint } from '../../../common/utils/timezone';
import { User } from '../user.entity';

export class UserProfileDto {
  id: string;
  email: string;
  displayName: string;
  weeklyGoal: number;
  timezone: string;
  createdAt: Date;

  static from(user: User): UserProfileDto {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      weeklyGoal: user.weeklyGoal,
      timezone: user.timezone,
      createdAt: user.createdAt,
    };
  }
}

export class UpdateProfileDto {
  /** Name shown in the app header. */
  @IsOptional()
  @IsString()
  @Length(1, 60)
  displayName?: string;

  /** Completed workouts per week needed to keep the streak alive. */
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(14)
  weeklyGoal?: number;

  /** IANA time zone, e.g. "Asia/Kuala_Lumpur". */
  @IsOptional()
  @IsString()
  @Validate(IsTimeZoneConstraint)
  timezone?: string;
}
