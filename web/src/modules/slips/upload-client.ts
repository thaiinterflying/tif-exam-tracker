import { ALLOWED_SLIP_MIME_TYPES, MAX_SLIP_BYTES } from "./constants";

export type UploadedSlip = { path: string; filename: string; mimeType: string; size: number };

export async function uploadResultSlip(
  file: File,
  onProgress: (percentage: number) => void,
  attemptId?: string,
): Promise<UploadedSlip> {
  if (!ALLOWED_SLIP_MIME_TYPES.some((mime) => mime === file.type)) {
    throw new Error("Choose a PDF, PNG, JPEG, WebP or GIF file.");
  }
  if (file.size === 0 || file.size > MAX_SLIP_BYTES) {
    throw new Error("Choose a non-empty file no larger than 10 MiB.");
  }

  const pathQuery = attemptId ? `?${new URLSearchParams({ attemptId })}` : "";
  const response = await fetch(`/api/slips/upload-url${pathQuery}`, { method: "POST" });
  if (!response.ok) throw new Error("The upload could not be started.");
  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("path" in payload) ||
    typeof payload.path !== "string" ||
    !("signedUrl" in payload) ||
    typeof payload.signedUrl !== "string"
  )
    throw new Error("The upload could not be started.");
  const { path, signedUrl } = payload;

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", signedUrl);
    xhr.timeout = 60_000;
    xhr.setRequestHeader("content-type", file.type);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error("The upload was rejected."));
    };
    xhr.onerror = () => reject(new Error("The upload was interrupted."));
    xhr.ontimeout = () =>
      reject(new Error("The upload timed out. Choose the file again to retry."));
    xhr.send(file);
  });

  return { path, filename: file.name, mimeType: file.type, size: file.size };
}
