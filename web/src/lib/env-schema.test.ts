import { describe, expect, it } from "vitest";

import { parseEnv } from "./env-schema";

const validEnvironment = {
  NODE_ENV: "test",
  DATABASE_URL: "postgresql://user:pass@localhost:5432/tif",
  DIRECT_URL: "postgresql://user:pass@localhost:5432/tif",
  AUTH_SECRET: "x".repeat(32),
  AUTH_URL: "http://localhost:3000",
  AUTH_TRUST_HOST: "true",
  APP_BASE_URL: "http://localhost:3000",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  CRON_SECRET: "cron-secret-1234567890",
  LOG_LEVEL: "info",
  STUDENT_PORTAL_ENABLED: "false",
};

describe("parseEnv", () => {
  it("parses a valid environment and applies defaults", () => {
    const env = parseEnv(validEnvironment);

    expect(env.STUDENT_PORTAL_ENABLED).toBe(false);
    expect(env.STUDENT_SUBMISSION_ENABLED).toBe(false);
    expect(env.SUPABASE_SLIP_BUCKET).toBe("result-slips");
    expect(env.LOG_LEVEL).toBe("info");
    expect(env.HEALTH_TOKEN).toBeUndefined();
  });

  it("reports a missing required variable by name only", () => {
    const { AUTH_SECRET, ...withoutSecret } = validEnvironment;
    void AUTH_SECRET;

    expect(() => parseEnv(withoutSecret)).toThrowError(/AUTH_SECRET/);
  });

  it("rejects an invalid URL", () => {
    expect(() => parseEnv({ ...validEnvironment, APP_BASE_URL: "not-a-url" })).toThrowError(
      /APP_BASE_URL/,
    );
  });

  it("parses boolean flags", () => {
    const env = parseEnv({
      ...validEnvironment,
      STUDENT_PORTAL_ENABLED: "true",
      AUTH_TRUST_HOST: "false",
    });

    expect(env.STUDENT_PORTAL_ENABLED).toBe(true);
    expect(env.AUTH_TRUST_HOST).toBe(false);
  });

  it("treats an empty optional token as absent", () => {
    const env = parseEnv({ ...validEnvironment, HEALTH_TOKEN: "" });
    expect(env.HEALTH_TOKEN).toBeUndefined();
  });
});
