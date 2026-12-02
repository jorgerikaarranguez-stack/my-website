import { env } from "@/lib/env";

export const PHOTO_BUCKET = "property-photos";

/**
 * Turns a stored photo path into a URL.
 * - `sample/...` → illustrations bundled with the app (public/sample), used only
 *   by the fictional sample listings.
 * - anything else → the public Supabase Storage bucket.
 */
export function photoUrl(path: string): string {
  if (path.startsWith("sample/")) return `/${path}`;
  return `${env.supabaseUrl}/storage/v1/object/public/${PHOTO_BUCKET}/${path}`;
}

/** SVG illustrations are served as-is (no image optimization needed). */
export function isIllustration(path: string): boolean {
  return path.endsWith(".svg");
}
