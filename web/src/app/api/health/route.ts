import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { sql } from "@/lib/db";
import { checkStorageReachable, isStorageConfigured } from "@/modules/slips/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("Health check timed out.")), ms);
    }),
  ]);
}

async function migrationCount(): Promise<number> {
  try {
    const rows = await withTimeout(
      sql<{ count: number }[]>`select count(*)::int as count from drizzle.__drizzle_migrations`,
      2_000,
    );
    return Number(rows[0]?.count ?? 0);
  } catch {
    return 0;
  }
}

/** API-022: minimal, unauthenticated health probe with no personal data. */
export async function GET(request: Request) {
  if (env.HEALTH_TOKEN) {
    const authorization = request.headers.get("authorization") ?? "";
    const expected = `Bearer ${env.HEALTH_TOKEN}`;
    if (authorization.length !== expected.length || authorization !== expected) {
      return NextResponse.json({ status: "forbidden" }, { status: 401 });
    }
  }

  let db = "error";
  let storage = "error";

  try {
    await withTimeout(sql`select 1`, 2_000);
    db = "ok";
  } catch {
    db = "error";
  }

  if (!isStorageConfigured()) {
    storage = "not_configured";
  } else {
    try {
      await withTimeout(checkStorageReachable(), 2_000);
      storage = "ok";
    } catch {
      storage = "error";
    }
  }

  const checkedAt = new Date().toISOString();
  const version = process.env.VERCEL_GIT_COMMIT_SHA ?? "local";

  if (db === "ok" && storage === "ok") {
    return NextResponse.json(
      { status: "ok", db, storage, version, migrations: await migrationCount(), checkedAt },
      { headers: { "cache-control": "no-store" } },
    );
  }

  return NextResponse.json(
    { status: "degraded", db, storage, version, checkedAt },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}
