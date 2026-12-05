import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  CreateExerciseDto,
  ExerciseDto,
  ExerciseProgressDto,
  ExerciseQueryDto,
  UpdateExerciseDto,
} from './dto/exercise.dto';
import { ExercisesService } from './exercises.service';

@ApiTags('exercises')
@ApiBearerAuth()
@Controller('exercises')
export class ExercisesController {
  constructor(private readonly exercises: ExercisesService) {}

  /** Built-in exercises plus the user's custom ones. */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ExerciseQueryDto): Promise<ExerciseDto[]> {
    return this.exercises.list(user.id, query);
  }

  @Get(':id')
  async get(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ExerciseDto> {
    return ExerciseDto.from(await this.exercises.findVisible(user.id, id));
  }

  /** Session-by-session history and all-time bests for charts. */
  @Get(':id/progress')
  progress(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ExerciseProgressDto> {
    return this.exercises.progress(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateExerciseDto): Promise<ExerciseDto> {
    return this.exercises.create(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExerciseDto,
  ): Promise<ExerciseDto> {
    return this.exercises.update(user.id, id, dto);
  }

  /** Only unused custom exercises can be deleted. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.exercises.remove(user.id, id);
  }
}
