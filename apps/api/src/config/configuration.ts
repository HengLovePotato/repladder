export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  authRateLimit: number;
}

/**
 * Reads and validates environment variables once at startup.
 * Fails fast with a readable message instead of crashing later at first use.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const errors: string[] = [];
  const nodeEnv = env.NODE_ENV ?? 'development';
  const databaseUrl = env.DATABASE_URL ?? '';
  const jwtSecret = env.JWT_SECRET ?? '';

  if (!databaseUrl) errors.push('DATABASE_URL is required');
  if (!jwtSecret) errors.push('JWT_SECRET is required');
  else if (nodeEnv === 'production' && jwtSecret.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters in production');
  }

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) errors.push('PORT must be a positive integer');

  const authRateLimit = Number(env.AUTH_RATE_LIMIT ?? 20);
  if (!Number.isInteger(authRateLimit) || authRateLimit <= 0) {
    errors.push('AUTH_RATE_LIMIT must be a positive integer');
  }

  if (errors.length) {
    throw new Error(`Invalid configuration:\n - ${errors.join('\n - ')}`);
  }

  return {
    nodeEnv,
    port,
    databaseUrl,
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '12h',
    corsOrigins: (env.CORS_ORIGINS ?? 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    authRateLimit,
  };
}
