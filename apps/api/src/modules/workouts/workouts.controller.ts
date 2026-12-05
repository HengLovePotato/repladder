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
  ActiveWorkoutDto,
  AddSetDto,
  AddWorkoutExerciseDto,
  StartWorkoutDto,
  UpdateSetDto,
  UpdateWorkoutDto,
  WorkoutDto,
  WorkoutListDto,
  WorkoutQueryDto,
} from './dto/workout.dto';
import { WorkoutsService } from './workouts.service';

@ApiTags('workouts')
@ApiBearerAuth()
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workouts: WorkoutsService) {}

  /** Workout history, newest first. */
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: WorkoutQueryDto): Promise<WorkoutListDto> {
    return this.workouts.list(user.id, query);
  }

  /** The workout currently in progress, if any. */
  @Get('active')
  active(@CurrentUser() user: AuthUser): Promise<ActiveWorkoutDto> {
    return this.workouts.active(user.id);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<WorkoutDto> {
    return this.workouts.get(user.id, id);
  }

  /** Start a workout from a routine or as an empty freestyle session. */
  @Post()
  start(@CurrentUser() user: AuthUser, @Body() dto: StartWorkoutDto): Promise<WorkoutDto> {
    return this.workouts.start(user.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWorkoutDto,
  ): Promise<WorkoutDto> {
    return this.workouts.update(user.id, id, dto);
  }

  /** IN_PROGRESS → COMPLETED. Drops unticked sets and records new personal bests. */
  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  complete(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WorkoutDto> {
    return this.workouts.complete(user.id, id);
  }

  /** IN_PROGRESS → DISCARDED. */
  @Post(':id/discard')
  @HttpCode(HttpStatus.OK)
  discard(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<WorkoutDto> {
    return this.workouts.discard(user.id, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.workouts.remove(user.id, id);
  }

  @Post(':id/exercises')
  addExercise(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddWorkoutExerciseDto,
  ): Promise<WorkoutDto> {
    return this.workouts.addExercise(user.id, id, dto);
  }

  @Delete(':id/exercises/:workoutExerciseId')
  removeExercise(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('workoutExerciseId', ParseUUIDPipe) workoutExerciseId: string,
  ): Promise<WorkoutDto> {
    return this.workouts.removeExercise(user.id, id, workoutExerciseId);
  }

  @Post(':id/exercises/:workoutExerciseId/sets')
  addSet(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('workoutExerciseId', ParseUUIDPipe) workoutExerciseId: string,
    @Body() dto: AddSetDto,
  ): Promise<WorkoutDto> {
    return this.workouts.addSet(user.id, id, workoutExerciseId, dto);
  }

  /** Edit weight, reps or RPE, or tick a set off as completed. */
  @Patch(':id/sets/:setId')
  updateSet(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('setId', ParseUUIDPipe) setId: string,
    @Body() dto: UpdateSetDto,
  ): Promise<WorkoutDto> {
    return this.workouts.updateSet(user.id, id, setId, dto);
  }

  @Delete(':id/sets/:setId')
  removeSet(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('setId', ParseUUIDPipe) setId: string,
  ): Promise<WorkoutDto> {
    return this.workouts.removeSet(user.id, id, setId);
  }
}
