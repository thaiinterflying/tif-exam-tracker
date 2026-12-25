import { config } from "dotenv";

config({ path: ".env.local" });
config();

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const endpoint = process.env.AWS_ENDPOINT_URL_S3;
const region = process.env.AWS_REGION ?? "us-east-1";
const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
const bucket = process.env.S3_SLIP_BUCKET ?? "result-slips";

if (!endpoint || !accessKeyId || !secretAccessKey) {
  throw new Error("Neon Object Storage environment is incomplete.");
}

const client = new S3Client({
  region,
  endpoint,
  credentials: { accessKeyId, secretAccessKey },
  forcePathStyle: true,
});

const path = `quarantine/storage-check/${crypto.randomUUID()}`;
const bytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

const uploadUrl = await getSignedUrl(
  client,
  new PutObjectCommand({ Bucket: bucket, Key: path }),
  { expiresIn: 300 },
);
console.log("signed upload url issued:", Boolean(uploadUrl));

const uploadRes = await fetch(uploadUrl, {
  method: "PUT",
  headers: { "content-type": "image/png" },
  body: bytes,
});
if (!uploadRes.ok) {
  throw new Error(`presigned PUT failed: ${uploadRes.status} ${uploadRes.statusText}`);
}
console.log("upload ok:", path);

const download = await client.send(new GetObjectCommand({ Bucket: bucket, Key: path }));
if (!download.Body) {
  throw new Error("download returned an empty body");
}
const read = await download.Body.transformToByteArray();
console.log("download bytes:", read.byteLength, "png signature:", read[0] === 0x89);

const signedUrl = await getSignedUrl(
  client,
  new GetObjectCommand({ Bucket: bucket, Key: path }),
  { expiresIn: 60 },
);
console.log("signed download url issued:", Boolean(signedUrl));

await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: path }));
console.log("storage check complete");
