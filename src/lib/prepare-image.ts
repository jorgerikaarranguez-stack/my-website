"use client";

/**
 * Prepares a photo for upload, entirely in the browser:
 *  - reads it (applying the camera's rotation),
 *  - shrinks it so the longest side is at most 1600px,
 *  - saves it as WebP (or JPEG where the browser can't make WebP),
 *  - lowers the quality step by step until it is under about 1 MB.
 *
 * Why: modern phone photos are 3–10 MB. Uploading them as-is is slow, hits the
 * 5 MB storage limit, and makes listing pages heavy. A 1600px photo is still
 * sharp on any screen.
 */

export const MAX_EDGE = 1600;
export const TARGET_BYTES = 1024 * 1024; // ~1 MB
const MAX_ORIGINAL_BYTES = 40 * 1024 * 1024; // refuse obviously wrong files (e.g. videos)
const QUALITIES = [0.82, 0.72, 0.62, 0.52];

export type PreparedImage = { blob: Blob; ext: "webp" | "jpg"; type: string; width: number; height: number };

export class PrepareImageError extends Error {}

const isHeic = (file: File) => /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Options for smaller images (profile pictures use 512px and ~200 KB). */
export type PrepareImageOptions = { maxEdge?: number; targetBytes?: number };

export async function prepareImage(
  file: File,
  { maxEdge = MAX_EDGE, targetBytes = TARGET_BYTES }: PrepareImageOptions = {},
): Promise<PreparedImage> {
  if (!file.type.startsWith("image/") && !isHeic(file)) {
    throw new PrepareImageError("This file isn't a photo. Choose a JPG, PNG, WebP, or iPhone photo.");
  }
  if (file.size > MAX_ORIGINAL_BYTES) {
    throw new PrepareImageError("This file is too large (over 40 MB). Choose a regular photo.");
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PrepareImageError(
      isHeic(file)
        ? "This browser can't open iPhone (HEIC) photos. Upload it from Safari on your iPhone, or set iPhone Settings → Camera → Formats → Most Compatible."
        : "This photo couldn't be opened. Try saving it as a JPG and uploading again.",
    );
  }

  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new PrepareImageError("Your browser couldn't process this photo.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // Prefer WebP; some older browsers silently return PNG instead, so check the result type.
  let type = "image/webp";
  let ext: PreparedImage["ext"] = "webp";
  const probe = await toBlob(canvas, type, QUALITIES[0]);
  if (!probe || probe.type !== "image/webp") {
    type = "image/jpeg";
    ext = "jpg";
  }

  let best: Blob | null = probe && probe.type === type ? probe : null;
  for (const quality of QUALITIES) {
    const blob = best && quality === QUALITIES[0] ? best : await toBlob(canvas, type, quality);
    if (!blob) continue;
    best = blob;
    if (blob.size <= targetBytes) break;
  }
  if (!best) throw new PrepareImageError("Your browser couldn't compress this photo.");

  return { blob: best, ext, type, width, height };
}

export function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
