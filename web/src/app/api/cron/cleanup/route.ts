import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { inArray, lt } from "drizzle-orm";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { resultSlips, rateLimitEvents } from "@/db/schema";
import { isStorageConfigured, listQuarantineObjects, removeObjects } from "@/modules/slips/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RETENTION_MS = 24 * 60 * 60 * 1000;

function authorised(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${env.CRON_SECRET}`;
  const givenBuffer = Buffer.from(header);
  const expectedBuffer = Buffer.from(expected);

  if (givenBuffer.length !== expectedBuffer.length) return false;
  return timingSafeEqual(givenBuffer, expectedBuffer);
}

/** API-025: idempotent daily cleanup. Accepts only the Vercel cron secret. */
export async function GET(request: Request) {
  const startedAt = Date.now();

  if (!authorised(request)) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const cutoff = new Date(Date.now() - RETENTION_MS);

    const deletedEvents = await db
      .delete(rateLimitEvents)
      .where(lt(rateLimitEvents.occurredAt, cutoff))
      .returning({ id: rateLimitEvents.id });

    let quarantineDeleted = 0;

    if (isStorageConfigured()) {
      const objects = await listQuarantineObjects();
      const candidates = objects
        .filter((object) => object.createdAt === null || object.createdAt < cutoff)
        .map((object) => object.path);

      if (candidates.length > 0) {
        const referenced = await db
          .select({ key: resultSlips.storageKey })
          .from(resultSlips)
          .where(inArray(resultSlips.storageKey, candidates));

        const referencedKeys = new Set(referenced.map((row) => row.key));
        const removable = candidates.filter((path) => !referencedKeys.has(path));

        await removeObjects(removable);
        quarantineDeleted = removable.length;
      }
    }

    const durationMs = Date.now() - startedAt;
    logger.info("cron.cleanup", {
      action: "cron.cleanup",
      durationMs,
      rateLimitDeleted: deletedEvents.length,
      quarantineDeleted,
    });

    return NextResponse.json(
      { rateLimitDeleted: deletedEvents.length, quarantineDeleted, durationMs },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    logger.error("cron.cleanup_failed", {
      action: "cron.cleanup",
      durationMs: Date.now() - startedAt,
      errorCode: "INTERNAL",
    });
    return NextResponse.json({ error: "INTERNAL" }, { status: 500 });
  }
}
