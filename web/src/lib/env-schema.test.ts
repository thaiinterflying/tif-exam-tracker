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
  AWS_ENDPOINT_URL_S3: "https://s3.neon.example.com",
  AWS_REGION: "aws-ap-southeast-1",
  AWS_ACCESS_KEY_ID: "neon-access-key",
  AWS_SECRET_ACCESS_KEY: "neon-secret-key",
  CRON_SECRET: "cron-secret-1234567890",
  LOG_LEVEL: "info",
  STUDENT_PORTAL_ENABLED: "false",
};

describe("parseEnv", () => {
  it("parses a valid environment and applies defaults", () => {
    const env = parseEnv(validEnvironment);

    expect(env.STUDENT_PORTAL_ENABLED).toBe(false);
    expect(env.STUDENT_SUBMISSION_ENABLED).toBe(false);
    expect(env.S3_SLIP_BUCKET).toBe("result-slips");
    expect(env.LOG_LEVEL).toBe("info");
    expect(env.HEALTH_TOKEN).toBeUndefined();
  });

  it("allows object storage variables to be omitted at build time", () => {
    const {
      AWS_ENDPOINT_URL_S3,
      AWS_REGION,
      AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY,
      ...withoutStorage
    } = validEnvironment;
    void AWS_ENDPOINT_URL_S3;
    void AWS_REGION;
    void AWS_ACCESS_KEY_ID;
    void AWS_SECRET_ACCESS_KEY;

    const env = parseEnv(withoutStorage);
    expect(env.AWS_ENDPOINT_URL_S3).toBeUndefined();
    expect(env.AWS_ACCESS_KEY_ID).toBeUndefined();
    expect(env.AWS_SECRET_ACCESS_KEY).toBeUndefined();
    expect(env.S3_SLIP_BUCKET).toBe("result-slips");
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
    expect(() =>
      parseEnv({ ...validEnvironment, AWS_ENDPOINT_URL_S3: "not-a-url" }),
    ).toThrowError(/AWS_ENDPOINT_URL_S3/);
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
