import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExercisesModule } from '../exercises/exercises.module';
import { ProgressionModule } from '../progression/progression.module';
import { RoutineExercise } from './routine-exercise.entity';
import { Routine } from './routine.entity';
import { RoutinesController } from './routines.controller';
import { RoutinesService } from './routines.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Routine, RoutineExercise]),
    ExercisesModule,
    ProgressionModule,
  ],
  controllers: [RoutinesController],
  providers: [RoutinesService],
  exports: [RoutinesService],
})
export class RoutinesModule {}
