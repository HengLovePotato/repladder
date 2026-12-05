import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { buildOpenApiDocument, configureApp } from './app.setup';
import { loadConfig, loadDotEnv } from './config/configuration';

async function bootstrap(): Promise<void> {
  loadDotEnv();
  const config = loadConfig();
  const app = await NestFactory.create(AppModule);
  configureApp(app, config.corsOrigins);
  app.enableShutdownHooks();

  if (config.nodeEnv !== 'production') {
    SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app));
  }

  await app.listen(config.port, '0.0.0.0');
  Logger.log(`RepLadder API listening on :${config.port}`, 'Bootstrap');
}

void bootstrap();
