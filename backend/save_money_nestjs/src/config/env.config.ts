import { registerAs } from '@nestjs/config';

// ── Database config ──────────────────────────────────────────────────────────
// Mirrors application.properties DB settings
export const databaseConfig = registerAs('database', () => {
  if (process.env.NODE_ENV === 'production') {
    if (!process.env.DB_PASSWORD) throw new Error('DB_PASSWORD env var is required in production');
    if (!process.env.DB_USERNAME) throw new Error('DB_USERNAME env var is required in production');
  }
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '3306', 10),
    username: process.env.DB_USERNAME ?? 'root',
    password: process.env.DB_PASSWORD ?? 'rootpassword',
    database: process.env.DB_DATABASE ?? 'db_save_money',
  };
});

// ── JWT config ───────────────────────────────────────────────────────────────
// Mirrors TokenJwtConfig constants
export const jwtConfig = registerAs('jwt', () => {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET env var is required in production');
    }
    console.warn('[SECURITY] JWT_SECRET is not set — using insecure default. Set JWT_SECRET for production!');
  }
  return {
    secret: process.env.JWT_SECRET ?? 'change_this_secret_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  };
});
