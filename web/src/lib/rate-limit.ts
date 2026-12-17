import { createHash } from "node:crypto";

import { and, count, eq, gte } from "drizzle-orm";

import { rateLimitEvents } from "@/db/schema";
import { db } from "@/lib/db";

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

function bucketKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

async function usedCount(bucket: string, since: Date): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(rateLimitEvents)
    .where(and(eq(rateLimitEvents.bucket, bucket), gte(rateLimitEvents.occurredAt, since)));

  return Number(rows[0]?.value ?? 0);
}

/**
 * Checks the sliding window without recording an attempt. Sign-in uses this before
 * verifying credentials so that successful sign-ins are not counted against the IP
 * failure budget (BR-035).
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const bucket = bucketKey(key);
  const since = new Date(Date.now() - windowMs);
  const used = await usedCount(bucket, since);

  if (used >= limit) {
    return { allowed: false, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/** Records one failed attempt for a bucket. */
export async function recordRateLimitFailure(key: string): Promise<void> {
  await db.insert(rateLimitEvents).values({ bucket: bucketKey(key) });
}

/**
 * Check-and-record used by tests and by callers that treat every call as an attempt.
 * Raw emails and IPs are hashed before storage.
 */
export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const result = await checkRateLimit(key, limit, windowMs);
  if (!result.allowed) return result;

  await recordRateLimitFailure(key);
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Clears an email bucket after a successful sign-in (BR-035). */
export async function resetRateLimit(key: string): Promise<void> {
  await db.delete(rateLimitEvents).where(eq(rateLimitEvents.bucket, bucketKey(key)));
}
