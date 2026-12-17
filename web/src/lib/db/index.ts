import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "@/lib/env";

/**
 * Server-only database client. Do not import this module from a Client Component.
 *
 * The pool is cached on `globalThis` in every environment. Next.js evaluates this
 * module once per server bundle, so without the cache each route chunk opens its
 * own pool and the Supabase pooler connection limit (default 15) is exhausted under
 * normal traffic, which makes queries queue until the request times out.
 *
 * Supavisor requires `prepare: false` (transaction mode cannot reuse named
 * statements across clients).
 */
const globalForDb = globalThis as unknown as {
  sql?: ReturnType<typeof postgres>;
};

const sql =
  globalForDb.sql ??
  postgres(env.DATABASE_URL, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });

globalForDb.sql = sql;

export const db = drizzle(sql);
export { sql };
