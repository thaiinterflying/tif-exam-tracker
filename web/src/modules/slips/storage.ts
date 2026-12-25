import "server-only";

import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { env } from "@/lib/env";

import {
  ALLOWED_SLIP_MIME_TYPES,
  DOWNLOAD_URL_TTL_SECONDS,
  isAllowedSlipMime,
  MAX_SLIP_BYTES,
  sanitiseFilename,
  UPLOAD_URL_TTL_SECONDS,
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

let cachedClient: S3Client | null = null;

export function isStorageConfigured(): boolean {
  return Boolean(env.AWS_ENDPOINT_URL_S3 && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY);
}

function getStorageClient(): { client: S3Client; bucket: string } {
  const endpoint = env.AWS_ENDPOINT_URL_S3;
  const accessKeyId = env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = env.AWS_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Object storage is not configured.");
  }

  if (!cachedClient) {
    // Neon Object Storage is S3-compatible with SigV4 and requires path-style addressing.
    cachedClient = new S3Client({
      region: env.AWS_REGION ?? "us-east-1",
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true,
    });
  }

  return { client: cachedClient, bucket: env.S3_SLIP_BUCKET };
}

export type SignedUpload = {
  path: string;
  token: string;
  signedUrl: string;
};

/** BR-058: one quarantine path per actor, no overwrite. */
export async function createQuarantineUpload(actorId: string): Promise<SignedUpload> {
  const { client, bucket } = getStorageClient();
  const path = `quarantine/${actorId}/${crypto.randomUUID()}`;
  const command = new PutObjectCommand({ Bucket: bucket, Key: path });
  const signedUrl = await getSignedUrl(client, command, { expiresIn: UPLOAD_URL_TTL_SECONDS });

  return { path, token: "", signedUrl };
}

/** BR-024: short-lived, authorized download only. Never stored or logged. */
export async function createDownloadUrl(storageKey: string): Promise<string> {
  const { client, bucket } = getStorageClient();
  const command = new GetObjectCommand({ Bucket: bucket, Key: storageKey });
  return getSignedUrl(client, command, { expiresIn: DOWNLOAD_URL_TTL_SECONDS });
}

export type StoredObject = {
  bytes: Uint8Array;
  mimeType: string | null;
  size: number;
};

export async function downloadObject(storageKey: string): Promise<StoredObject> {
  const { client, bucket } = getStorageClient();
  const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: storageKey }));

  if (!response.Body) {
    throw new Error("The uploaded file could not be read.");
  }

  const bytes = await response.Body.transformToByteArray();
  return {
    bytes,
    mimeType: response.ContentType ?? null,
    size: bytes.byteLength,
  };
}

export async function deleteObject(storageKey: string): Promise<void> {
  const { client, bucket } = getStorageClient();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: storageKey }));
}

/** Best-effort removal used on rollback paths. Never throws to the caller. */
export async function deleteObjectQuietly(storageKey: string): Promise<void> {
  if (!isStorageConfigured()) return;
  try {
    await deleteObject(storageKey);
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
  const { client, bucket } = getStorageClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: permanentPath,
      Body: bytes,
      ContentType: mimeType,
    }),
  );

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
  const { client, bucket } = getStorageClient();
  await client.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }));
}

export type QuarantineObject = { path: string; createdAt: Date | null };

/** Recursively lists quarantine objects for the cleanup job (API-025). */
export async function listQuarantineObjects(): Promise<QuarantineObject[]> {
  const { client, bucket } = getStorageClient();
  const objects: QuarantineObject[] = [];
  let continuationToken: string | undefined;

  do {
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: "quarantine/",
        MaxKeys: 1000,
        ContinuationToken: continuationToken,
      }),
    );

    for (const entry of response.Contents ?? []) {
      if (!entry.Key) continue;
      objects.push({
        path: entry.Key,
        createdAt: entry.LastModified ?? null,
      });
    }

    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
  } while (continuationToken);

  return objects;
}

export async function removeObjects(keys: readonly string[]): Promise<void> {
  if (keys.length === 0) return;
  const { client, bucket } = getStorageClient();

  for (let index = 0; index < keys.length; index += 100) {
    const batch = keys.slice(index, index + 100);
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: batch.map((Key) => ({ Key })),
          Quiet: true,
        },
      }),
    );
  }
}
