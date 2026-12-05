import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { applyTestEnv } from './test-env';

export interface TestUser {
  token: string;
  id: string;
  email: string;
}

export interface TestContext {
  app: INestApplication;
  ds: DataSource;
  http: () => ReturnType<typeof request>;
  exercises: Record<string, string>;
}

const BUILT_INS: Array<[string, string, string]> = [
  ['Bench Press', 'CHEST', 'BARBELL'],
  ['Back Squat', 'QUADS', 'BARBELL'],
  ['Barbell Row', 'BACK', 'BARBELL'],
  ['Lat Pulldown', 'BACK', 'CABLE'],
];

/** Boots the full Nest app (same pipeline as production) against the test database. */
export async function createTestApp(env: Record<string, string> = {}): Promise<TestContext> {
  applyTestEnv(env);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: ['error'] });
  configureApp(app, ['http://localhost:5173']);
  await app.init();
  const ds = app.get(DataSource);
  await resetDatabase(ds);

  const exercises: Record<string, string> = {};
  for (const [name, muscle, equipment] of BUILT_INS) {
    const [row] = await ds.query(
      `INSERT INTO exercises (name, muscle_group, equipment) VALUES ($1, $2, $3) RETURNING id`,
      [name, muscle, equipment],
    );
    exercises[name] = row.id;
  }

  return { app, ds, http: () => request(app.getHttpServer()), exercises };
}

export async function resetDatabase(ds: DataSource): Promise<void> {
  await ds.query('TRUNCATE users, exercises RESTART IDENTITY CASCADE');
}

let counter = 0;

export async function registerUser(ctx: TestContext, name = 'Tester'): Promise<TestUser> {
  counter += 1;
  const email = `user${counter}-${Date.now()}@example.com`;
  const res = await ctx
    .http()
    .post('/api/auth/register')
    .send({ email, password: 'correct-horse-battery', displayName: name })
    .expect(201);
  return { token: res.body.accessToken, id: res.body.user.id, email };
}

export const auth = (user: TestUser) => ({ Authorization: `Bearer ${user.token}` });
