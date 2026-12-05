import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/database/typeorm.options';
import { TEST_DATABASE_URL } from './test-env';

/** Recreates the test database schema from migrations once per test run. */
export default async function globalSetup(): Promise<void> {
  const ds = new DataSource({ ...buildDataSourceOptions(TEST_DATABASE_URL), logging: false });
  await ds.initialize();
  await ds.query('DROP SCHEMA IF EXISTS public CASCADE');
  await ds.query('CREATE SCHEMA public');
  await ds.runMigrations({ transaction: 'each' });
  await ds.destroy();
}
