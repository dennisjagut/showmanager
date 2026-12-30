import type { UploadStarted } from "@/lib/api/types";

// Uploads an audio file from the browser directly to the API, in parts: a proxy may cut off long requests, and after a
// lost connection only one part has to be sent again.

const UPLOADS = "/api/v1/songs/uploads";
const PART_BYTES = 2 * 1024 * 1024;
const MAX_BYTES = 300 * 1024 * 1024;
// Pauses before trying a part again
const RETRY_MS = [1000, 4000];

// The messages are under "songUpload.errors". All but the last two come from the API (backend/songs/audio.py).
export const UPLOAD_ERRORS = [
  "too_large",
  "unknown_format",
  "unreadable",
  "upload_missing",
  "upload_incomplete",
  "login",
  "failed",
] as const;

export type UploadErrorCode = (typeof UPLOAD_ERRORS)[number];

export class UploadError extends Error {
  constructor(public readonly code: UploadErrorCode) {
    super(code);
  }
}

// From the "detail" of the API's error answer
export function uploadErrorCode(detail: unknown): UploadErrorCode {
  const code = (detail as { code?: unknown } | undefined)?.code;
  return UPLOAD_ERRORS.find((c) => c === code) ?? "failed";
}

async function send(url: string, init: RequestInit): Promise<Response> {
  for (const pause of [...RETRY_MS, null]) {
    const response = await fetch(url, init).catch(() => null);
    if (response?.ok) return response;
    if (response?.status === 401) throw new UploadError("login");
    if (response && response.status < 500) {
      const answer = (await response.json().catch(() => null)) as { detail?: unknown } | null;
      throw new UploadError(uploadErrorCode(answer?.detail));
    }
    if (pause !== null) await new Promise((resolve) => setTimeout(resolve, pause));
  }
  throw new UploadError("failed");
}

/** Returns the ID of the finished upload. `onProgress` gets the sent share from 0 to 1. */
export async function uploadFile(file: File, onProgress: (share: number) => void): Promise<string> {
  if (file.size > MAX_BYTES) throw new UploadError("too_large");
  if (file.size === 0) throw new UploadError("unreadable");
  const started = await send(UPLOADS, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ size: file.size }),
  });
  const { id } = (await started.json()) as UploadStarted;
  for (let offset = 0; offset < file.size; offset += PART_BYTES) {
    await send(`${UPLOADS}/${id}?offset=${offset}`, {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: file.slice(offset, offset + PART_BYTES),
    });
    onProgress(Math.min(1, (offset + PART_BYTES) / file.size));
  }
  return id;
}
