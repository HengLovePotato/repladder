import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import { NextSessionDto, RoutineDto, SaveRoutineDto } from './dto/routine.dto';
import { RoutinesService } from './routines.service';

@ApiTags('routines')
@ApiBearerAuth()
@Controller('routines')
export class RoutinesController {
  constructor(private readonly routines: RoutinesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<RoutineDto[]> {
    return this.routines.list(user.id);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<RoutineDto> {
    return this.routines.get(user.id, id);
  }

  /** Preview of the weights and reps the next session will prescribe. */
  @Get(':id/next')
  next(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<NextSessionDto> {
    return this.routines.nextSession(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: SaveRoutineDto): Promise<RoutineDto> {
    return this.routines.create(user.id, dto);
  }

  /** Replace the routine, including its ordered exercise list. */
  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveRoutineDto,
  ): Promise<RoutineDto> {
    return this.routines.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.routines.remove(user.id, id);
  }
}
