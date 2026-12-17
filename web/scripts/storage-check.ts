import { config } from "dotenv";

config({ path: ".env.local" });
config();

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucketName = process.env.SUPABASE_SLIP_BUCKET ?? "result-slips";

if (!url || !key) {
  throw new Error("Supabase storage environment is incomplete.");
}

const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = client.storage.from(bucketName);

const path = `quarantine/storage-check/${crypto.randomUUID()}`;
const bytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

const signed = await bucket.createSignedUploadUrl(path, { upsert: false });
if (signed.error || !signed.data) {
  throw new Error(`createSignedUploadUrl failed: ${signed.error?.message}`);
}
console.log("signed upload path created:", signed.data.path);

const uploaded = await bucket.uploadToSignedUrl(signed.data.path, signed.data.token, bytes, {
  contentType: "image/png",
  upsert: false,
});
if (uploaded.error) {
  throw new Error(`uploadToSignedUrl failed: ${uploaded.error.message}`);
}
console.log("upload ok:", uploaded.data?.path);

const download = await bucket.download(signed.data.path);
if (download.error || !download.data) {
  throw new Error(`download failed: ${download.error?.message}`);
}
const read = new Uint8Array(await download.data.arrayBuffer());
console.log("download bytes:", read.byteLength, "png signature:", read[0] === 0x89);

const signedUrl = await bucket.createSignedUrl(signed.data.path, 60);
console.log("signed download url issued:", Boolean(signedUrl.data?.signedUrl));

const removed = await bucket.remove([signed.data.path]);
if (removed.error) {
  throw new Error(`remove failed: ${removed.error.message}`);
}
console.log("storage check complete");
