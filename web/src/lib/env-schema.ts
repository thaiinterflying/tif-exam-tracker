import { z } from "zod";

const booleanFlag = z.enum(["true", "false"]).transform((value) => value === "true");

const optionalString = (minimum: number) =>
  z.preprocess(
    (value) => (value === "" || value === undefined ? undefined : value),
    z.string().min(minimum).optional(),
  );

const optionalUrl = z.preprocess(
  (value) => (value === "" || value === undefined ? undefined : value),
  z.string().url().optional(),
);

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_URL: optionalUrl,
  AUTH_TRUST_HOST: booleanFlag.default("true"),
  APP_BASE_URL: z.string().url(),
  // Neon Object Storage (S3-compatible private bucket). Optional at build time so deployments
  // succeed before credentials are configured; storage calls fail loudly if unset.
  AWS_ENDPOINT_URL_S3: optionalUrl,
  AWS_REGION: optionalString(1),
  AWS_ACCESS_KEY_ID: optionalString(1),
  AWS_SECRET_ACCESS_KEY: optionalString(1),
  S3_SLIP_BUCKET: z.string().min(1).default("result-slips"),
  STUDENT_PORTAL_ENABLED: booleanFlag.default("false"),
  STUDENT_SUBMISSION_ENABLED: booleanFlag.default("false"),
  CRON_SECRET: z.string().min(16),
  HEALTH_TOKEN: optionalString(16),
  TEST_DATABASE_URL: optionalString(1),
  SEED_ADMIN_EMAIL: optionalString(3),
  SEED_ADMIN_PASSWORD: optionalString(12),
  SEED_STAFF_PASSWORD: optionalString(12),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse once. Only variable names are reported; values are never included in the error
 * because they can contain secrets.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const names = result.error.issues
      .map((issue) => issue.path.join(".") || "environment")
      .join(", ");

    throw new Error(`Invalid environment configuration: ${names}`);
  }

  return Object.freeze(result.data);
}
