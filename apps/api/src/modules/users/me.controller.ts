import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { UpdateProfileDto, UserProfileDto } from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  /** The signed-in user's profile. */
  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<UserProfileDto> {
    return UserProfileDto.from(await this.users.findById(user.id));
  }

  /** Update display name, weekly goal or time zone. */
  @Patch()
  async update(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<UserProfileDto> {
    return UserProfileDto.from(await this.users.update(user.id, dto));
  }
}
