import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { checkRateLimit, consumeRateLimit, recordRateLimitFailure, resetRateLimit } from "@/lib/rate-limit";
import { closeDatabase, resetDatabase } from "@/test/db";

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closeDatabase();
});

describe("sign-in throttling (BR-035)", () => {
  it("allows five attempts and blocks the sixth for the same bucket", async () => {
    const key = "signin:email:fixture@tif.ac.th";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(consumeRateLimit(key, 5, 15 * 60 * 1000)).resolves.toMatchObject({
        allowed: true,
      });
    }

    await expect(consumeRateLimit(key, 5, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: false,
    });
  });

  it("clears an email bucket after a successful sign-in", async () => {
    const key = "signin:email:fixture@tif.ac.th";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await consumeRateLimit(key, 5, 15 * 60 * 1000);
    }

    await resetRateLimit(key);

    await expect(consumeRateLimit(key, 5, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: true,
    });
  });

  it("checks without recording, then records only failures", async () => {
    const key = "signin:ip:198.51.100.7";

    await expect(checkRateLimit(key, 1, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: true,
    });
    await expect(checkRateLimit(key, 1, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: true,
    });

    await recordRateLimitFailure(key);

    await expect(checkRateLimit(key, 1, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: false,
    });
  });

  it("keeps buckets independent", async () => {
    const first = "signin:ip:203.0.113.10";
    const second = "signin:ip:203.0.113.11";

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await consumeRateLimit(first, 5, 15 * 60 * 1000);
    }

    await expect(consumeRateLimit(first, 5, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: false,
    });
    await expect(consumeRateLimit(second, 5, 15 * 60 * 1000)).resolves.toMatchObject({
      allowed: true,
    });
  });
});
