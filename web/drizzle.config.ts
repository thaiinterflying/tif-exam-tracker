import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { defineConfig } from "drizzle-kit";

import { parseEnv } from "./src/lib/env-schema";

const env = parseEnv(process.env);

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: env.DIRECT_URL },
  strict: true,
  verbose: true,
});
