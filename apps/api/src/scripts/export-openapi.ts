/**
 * Writes the OpenAPI document to docs/openapi.yaml without starting the server
 * or touching the database. Run after `npm run build` so the Swagger CLI plugin
 * metadata (DTO properties, doc comments) is present:
 *
 *   npm run build -w apps/api && npm run openapi:export -w apps/api
 */
import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { stringify } from 'yaml';
import { AppModule } from '../app.module';
import { buildOpenApiDocument, configureApp } from '../app.setup';

async function main(): Promise<void> {
  // Preview mode resolves the module graph without instantiating providers,
  // so no database connection is needed. Placeholder env keeps config happy.
  process.env.DATABASE_URL ??= 'postgres://unused@localhost/unused';
  process.env.JWT_SECRET ??= 'openapi-export-placeholder-secret-0000';

  const app = await NestFactory.create(AppModule, { preview: true, logger: false });
  configureApp(app, []);
  const document = buildOpenApiDocument(app);
  const out = resolve(process.argv[2] ?? resolve(__dirname, '../../../../docs/openapi.yaml'));
  writeFileSync(out, stringify(document, { lineWidth: 0, aliasDuplicateObjects: false }));
  console.info(`OpenAPI document written to ${out}`);
  await app.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
