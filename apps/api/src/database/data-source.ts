import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { loadDotEnv } from '../config/configuration';
import { buildDataSourceOptions } from './typeorm.options';

loadDotEnv();

/** Entry point for the TypeORM CLI (migration:run / revert / generate). */
const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL must be set to run migrations');
}

export default new DataSource(buildDataSourceOptions(url));
