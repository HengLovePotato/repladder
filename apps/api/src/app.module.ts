import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_CONFIG, AppConfigModule } from './config/config.module';
import { AppConfig } from './config/configuration';
import { buildDataSourceOptions } from './database/typeorm.options';
import { AuthModule } from './modules/auth/auth.module';
import { ExercisesModule } from './modules/exercises/exercises.module';
import { RoutinesModule } from './modules/routines/routines.module';
import { RecordsModule } from './modules/records/records.module';
import { WorkoutsModule } from './modules/workouts/workouts.module';
import { StatsModule } from './modules/stats/stats.module';
import { HealthController } from './modules/health/health.controller';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => buildDataSourceOptions(config.databaseUrl),
    }),
    AuthModule,
    UsersModule,
    ExercisesModule,
    RoutinesModule,
    RecordsModule,
    WorkoutsModule,
    StatsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
