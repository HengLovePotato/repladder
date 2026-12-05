/** Integration tests run against a real PostgreSQL database, never the dev one. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgres://repladder:repladder@localhost:5432/repladder_test';

export function applyTestEnv(overrides: Record<string, string> = {}): void {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: TEST_DATABASE_URL,
    JWT_SECRET: 'test-secret-test-secret-test-secret-42',
    JWT_EXPIRES_IN: '1h',
    AUTH_RATE_LIMIT: '1000',
    CORS_ORIGINS: 'http://localhost:5173',
    ...overrides,
  });
}
