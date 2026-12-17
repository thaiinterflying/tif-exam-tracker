import { config } from "dotenv";

config({ path: ".env.local" });
config();

if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

if (!process.env.DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL or DATABASE_URL must be configured for integration tests.");
}
