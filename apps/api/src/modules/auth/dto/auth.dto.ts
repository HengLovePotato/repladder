import { IsEmail, IsString, Length, MaxLength, MinLength } from 'class-validator';
import { UserProfileDto } from '../../users/dto/user.dto';

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email: string;

  /** At least 8 characters. */
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @IsString()
  @Length(1, 60)
  displayName: string;
}

export class LoginDto {
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}

export class AuthResponseDto {
  /** JWT to send as `Authorization: Bearer <token>`. */
  accessToken: string;
  user: UserProfileDto;
}
