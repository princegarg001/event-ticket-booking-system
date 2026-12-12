import { z } from 'zod';

const SECONDS_PER_UNIT = { s: 1, m: 60, h: 3600, d: 86_400 } as const;

/** Parses durations like "15m", "12h" or "1d" into seconds. */
const duration = z
  .string()
  .regex(/^\d+[smhd]$/, 'must look like 15m, 12h or 1d')
  .transform(
    (v) => Number(v.slice(0, -1)) * SECONDS_PER_UNIT[v.slice(-1) as keyof typeof SECONDS_PER_UNIT],
  );

/**
 * Comma-separated allowed origins, normalised: trimmed, no trailing slash, and a bare host
 * (as Render and similar platforms provide it) treated as https.
 */
const origins = z.string().transform((list) =>
  list
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .map((origin) => (origin.includes('://') ? origin : `https://${origin}`)),
);

/**
 * Single, validated source of runtime configuration. The app refuses to boot on a
 * misconfiguration instead of failing later on the first request that needs a value.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  /** Access-token lifetime, in seconds after parsing. */
  JWT_EXPIRES_IN: duration.default('1d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  CORS_ORIGIN: origins.default('http://localhost:5173'),
  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60_000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(120),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`);
  }
  return parsed.data;
}
