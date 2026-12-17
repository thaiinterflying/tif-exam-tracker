import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { parseEnv } from "../../lib/env-schema";
import { hashPassword } from "../../modules/auth/password";
import { users } from "../schema";

const env = parseEnv(process.env);

if (!env.SEED_ADMIN_PASSWORD) {
  console.error("SEED_ADMIN_PASSWORD is required to seed the initial accounts.");
  process.exit(1);
}

const initialAccounts = [
  { email: "sirirumppa.ara@tif.ac.th", role: "admin" as const },
  { email: "keerthan.kar@tif.ac.th", role: "staff" as const },
  { email: "prapatsorn.sab@tif.ac.th", role: "staff" as const },
  { email: "natdanai.man@tif.ac.th", role: "staff" as const },
  { email: "nattapon.sue@tif.ac.th", role: "staff" as const },
];

function displayName(email: string): string {
  return email
    .split("@")[0]!
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const sql = postgres(env.DIRECT_URL, { prepare: false, max: 1, connect_timeout: 10 });
const db = drizzle(sql);

try {
  let created = 0;
  let skipped = 0;

  for (const account of initialAccounts) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, account.email))
      .limit(1);

    if (existing.length > 0) {
      skipped += 1;
      continue;
    }

    const password =
      account.role === "admin"
        ? env.SEED_ADMIN_PASSWORD!
        : (env.SEED_STAFF_PASSWORD ?? env.SEED_ADMIN_PASSWORD!);

    await db.insert(users).values({
      name: displayName(account.email),
      email: account.email,
      passwordHash: await hashPassword(password),
      role: account.role,
      isActive: true,
      // The operator chose the initial password, so the forced-change gate is not used
      // for the bootstrap accounts. Accounts created in the UI start with `true`.
      mustChangePassword: false,
    });

    created += 1;
  }

  console.log(`Account seed completed: ${created} created, ${skipped} already present.`);
} finally {
  await sql.end({ timeout: 5 });
}
