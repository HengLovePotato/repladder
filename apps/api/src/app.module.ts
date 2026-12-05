import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_CONFIG, AppConfigModule } from './config/config.module';
import { AppConfig } from './config/configuration';
import { buildDataSourceOptions } from './database/typeorm.options';
import { HealthController } from './modules/health/health.controller';

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => buildDataSourceOptions(config.databaseUrl),
    }),
  ],
  controllers: [HealthController],
})
export class AppModule {}
