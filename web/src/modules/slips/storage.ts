import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

import {
  ALLOWED_SLIP_MIME_TYPES,
  DOWNLOAD_URL_TTL_SECONDS,
  isAllowedSlipMime,
  MAX_SLIP_BYTES,
  sanitiseFilename,
  type AllowedSlipMime,
} from "./constants";

export {
  ALLOWED_SLIP_MIME_TYPES,
  DOWNLOAD_URL_TTL_SECONDS,
  MAX_SLIP_BYTES,
  isAllowedSlipMime,
  sanitiseFilename,
  type AllowedSlipMime,
};

const storage = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
}).storage.from(env.SUPABASE_SLIP_BUCKET);

export type SignedUpload = {
  path: string;
  token: string;
  signedUrl: string;
};

/** BR-058: one quarantine path per actor, no overwrite. */
export async function createQuarantineUpload(actorId: string): Promise<SignedUpload> {
  const path = `quarantine/${actorId}/${crypto.randomUUID()}`;
  const { data, error } = await storage.createSignedUploadUrl(path, { upsert: false });

  if (error || !data) {
    throw new Error("Could not create an upload URL.", { cause: error });
  }

  return { path: data.path, token: data.token, signedUrl: data.signedUrl };
}

/** BR-024: short-lived, authorized download only. Never stored or logged. */
export async function createDownloadUrl(storageKey: string): Promise<string> {
  const { data, error } = await storage.createSignedUrl(storageKey, DOWNLOAD_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    throw new Error("Could not create a download URL.", { cause: error });
  }

  return data.signedUrl;
}

export type StoredObject = {
  bytes: Uint8Array;
  mimeType: string | null;
  size: number;
};

export async function downloadObject(storageKey: string): Promise<StoredObject> {
  const { data, error } = await storage.download(storageKey);

  if (error || !data) {
    throw new Error("The uploaded file could not be read.", { cause: error });
  }

  const bytes = new Uint8Array(await data.arrayBuffer());
  return { bytes, mimeType: data.type || null, size: bytes.byteLength };
}

export async function deleteObject(storageKey: string): Promise<void> {
  const { error } = await storage.remove([storageKey]);
  if (error) {
    throw new Error("The temporary file could not be removed.", { cause: error });
  }
}

/** Best-effort removal used on rollback paths. Never throws to the caller. */
export async function deleteObjectQuietly(storageKey: string): Promise<void> {
  try {
    await storage.remove([storageKey]);
  } catch {
    // The cleanup job removes unreferenced objects later.
  }
}

/** Moves validated bytes into their permanent private path and clears quarantine. */
export async function promoteQuarantineObject(
  quarantinePath: string,
  permanentPath: string,
  bytes: Uint8Array,
  mimeType: AllowedSlipMime,
  options?: { keepQuarantine: boolean },
): Promise<void> {
  const { error } = await storage.upload(permanentPath, bytes, {
    contentType: mimeType,
    upsert: false,
  });

  if (error) {
    throw new Error("The result slip could not be stored.", { cause: error });
  }

  if (!options?.keepQuarantine) await deleteObjectQuietly(quarantinePath);
}

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((value, index) => bytes[offset + index] === value);
}

/**
 * BR-023: magic-byte sniffing. The declared MIME type must also match the sniffed type;
 * an extension rename cannot pass this check.
 */
export function sniffMimeType(bytes: Uint8Array): AllowedSlipMime | null {
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return "application/pdf";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

/** Reachability probe for the health endpoint (API-022). */
export async function checkStorageReachable(): Promise<void> {
  const { error } = await storage.list("", { limit: 1 });
  if (error) throw new Error("Storage is unreachable.", { cause: error });
}

export type QuarantineObject = { path: string; createdAt: Date | null };

async function listPrefix(prefix: string, acc: QuarantineObject[]): Promise<void> {
  const { data, error } = await storage.list(prefix, { limit: 1000 });
  if (error || !data) {
    throw new Error("Could not list the quarantine prefix.", { cause: error });
  }

  for (const entry of data) {
    const path = `${prefix}${prefix.endsWith("/") ? "" : "/"}${entry.name}`;
    if (entry.id === null) {
      await listPrefix(`${path}/`, acc);
      continue;
    }
    acc.push({
      path,
      createdAt: entry.created_at ? new Date(entry.created_at) : null,
    });
  }
}

/** Recursively lists quarantine objects for the cleanup job (API-025). */
export async function listQuarantineObjects(): Promise<QuarantineObject[]> {
  const objects: QuarantineObject[] = [];
  await listPrefix("quarantine", objects);
  return objects;
}

export async function removeObjects(keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;

  for (let index = 0; index < keys.length; index += 100) {
    const batch = keys.slice(index, index + 100);
    const { error } = await storage.remove(batch);
    if (error) {
      throw new Error("Could not remove quarantine objects.", { cause: error });
    }
  }
}
