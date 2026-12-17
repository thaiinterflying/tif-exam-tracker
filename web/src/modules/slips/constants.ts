export const ALLOWED_SLIP_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
] as const;

export type AllowedSlipMime = (typeof ALLOWED_SLIP_MIME_TYPES)[number];

export const MAX_SLIP_BYTES = 10 * 1024 * 1024;
export const UPLOAD_URL_TTL_SECONDS = 300;
export const DOWNLOAD_URL_TTL_SECONDS = 60;

export function isAllowedSlipMime(value: string): value is AllowedSlipMime {
  return (ALLOWED_SLIP_MIME_TYPES as readonly string[]).includes(value);
}

export function sanitiseFilename(value: string): string {
  const base = value.split(/[\\/]/).pop() ?? "result-slip";
  return base
    .replace(/[^\w.\- ()]/g, "_")
    .replace(/\s+/g, " ")
    .slice(0, 120);
}
