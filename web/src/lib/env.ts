import { parseEnv } from "./env-schema";

/**
 * The only module that reads `process.env`. Import it from server code only; the storage
 * adapter carries the `server-only` guard for service-role secrets. Never log or return
 * `env`.
 */
export const env = parseEnv(process.env);
