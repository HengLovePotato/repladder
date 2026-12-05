import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';

/**
 * Shared TypeORM options for the Nest app, the migration CLI and the seed script.
 * Schema changes only ever happen through migrations (`synchronize` is always off).
 */
export function buildDataSourceOptions(databaseUrl: string): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    entities: [join(__dirname, '..', 'modules', '**', '*.entity.{ts,js}')],
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    synchronize: false,
    migrationsRun: false,
    logging: ['error'],
  };
}
