import { config } from "dotenv";

config({ path: ".env.local" });
config();

import postgres from "postgres";

import { parseEnv } from "../../lib/env-schema";
import { seedCatalogue } from "./catalogue";

const env = parseEnv(process.env);
const sql = postgres(env.DIRECT_URL, {
  prepare: false,
  max: 1,
  connect_timeout: 10,
});

try {
  await seedCatalogue(sql);
  console.log("Catalogue seed completed.");
} finally {
  await sql.end({ timeout: 5 });
}
