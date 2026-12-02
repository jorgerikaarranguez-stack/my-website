"use server";

import { z } from "zod";

import { PHOTO_BUCKET } from "@/lib/photos";
import { afterChange, dbError, fail, landlordContext, type ActionResult } from "@/server/action-utils";

/**
 * Photos are uploaded straight from the browser to Supabase Storage (so large
 * files don't pass through our server); storage policies only allow writing
 * into `{landlordId}/{propertyId}/`. These actions then manage the database rows.
 */

const recordSchema = z.object({
  propertyId: z.uuid(),
  storagePath: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/),
});

export async function recordPhotoAction(input: unknown): Promise<ActionResult<{ sentToReview: boolean }>> {
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) return fail("Invalid photo.");
  const { propertyId, storagePath } = parsed.data;
  const { user, supabase } = await landlordContext();

  if (!storagePath.startsWith(`${user.id}/${propertyId}/`)) return fail("Invalid photo location.");

  const { data: property } = await supabase
    .from("properties")
    .select("status, property_photos ( id )")
    .eq("id", propertyId)
    .eq("landlord_id", user.id)
    .maybeSingle();
  if (!property) return fail("Property not found.");

  const isFirst = property.property_photos.length === 0;
  const { error } = await supabase.from("property_photos").insert({
    property_id: propertyId,
    storage_path: storagePath,
    is_cover: isFirst,
    sort_order: property.property_photos.length,
  });
  if (error) {
    // Don't leave an orphaned file behind.
    await supabase.storage.from(PHOTO_BUCKET).remove([storagePath]);
    return fail(dbError(error, "The photo could not be saved."));
  }

  afterChange({ publicPages: true });
  return { ok: true, data: { sentToReview: property.status === "published" } };
}

export async function deletePhotoAction(photoId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(photoId).success) return fail("Invalid photo.");
  const { user, supabase } = await landlordContext();

  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, storage_path, is_cover, property_id, properties!inner ( landlord_id )")
    .eq("id", photoId)
    .eq("properties.landlord_id", user.id)
    .maybeSingle();
  if (!photo) return fail("Photo not found.");

  const { error } = await supabase.from("property_photos").delete().eq("id", photoId);
  if (error) return fail(dbError(error));

  if (!photo.storage_path.startsWith("sample/")) {
    await supabase.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
  }

  // Keep a cover photo if any photos remain.
  if (photo.is_cover) {
    const { data: next } = await supabase
      .from("property_photos")
      .select("id")
      .eq("property_id", photo.property_id)
      .order("sort_order")
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("property_photos").update({ is_cover: true }).eq("id", next.id);
  }

  afterChange({ publicPages: true });
  return { ok: true };
}

/**
 * Moves a photo one place earlier or later in the gallery order.
 * Only the existing sort_order column changes (landlords may already update it
 * for their own photos — RLS + column grant); no schema or policy change.
 */
export async function movePhotoAction(photoId: string, direction: "earlier" | "later"): Promise<ActionResult> {
  if (!z.uuid().safeParse(photoId).success || !["earlier", "later"].includes(direction)) return fail("Invalid request.");
  const { user, supabase } = await landlordContext();

  const { data: photo } = await supabase
    .from("property_photos")
    .select("property_id, properties!inner ( landlord_id )")
    .eq("id", photoId)
    .eq("properties.landlord_id", user.id)
    .maybeSingle();
  if (!photo) return fail("Photo not found.");

  const { data: all, error } = await supabase
    .from("property_photos")
    .select("id")
    .eq("property_id", photo.property_id)
    .order("sort_order")
    .order("created_at");
  if (error || !all) return fail("Photos could not be loaded.");

  const ids = all.map((p) => p.id);
  const from = ids.indexOf(photoId);
  const to = direction === "earlier" ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= ids.length) return { ok: true }; // already at the edge
  [ids[from], ids[to]] = [ids[to], ids[from]];

  // Rewrite positions 0..n-1 so the order is always clean.
  for (const [index, id] of ids.entries()) {
    const { error: e } = await supabase.from("property_photos").update({ sort_order: index }).eq("id", id);
    if (e) return fail(dbError(e, "The new order could not be saved."));
  }

  afterChange({ publicPages: true });
  return { ok: true };
}

export async function setCoverPhotoAction(photoId: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(photoId).success) return fail("Invalid photo.");
  const { user, supabase } = await landlordContext();

  const { data: photo } = await supabase
    .from("property_photos")
    .select("id, property_id, properties!inner ( landlord_id )")
    .eq("id", photoId)
    .eq("properties.landlord_id", user.id)
    .maybeSingle();
  if (!photo) return fail("Photo not found.");

  // Only one cover is allowed (unique index), so clear the old one first.
  const { error: clearError } = await supabase
    .from("property_photos")
    .update({ is_cover: false })
    .eq("property_id", photo.property_id)
    .eq("is_cover", true);
  if (clearError) return fail(dbError(clearError));

  const { error } = await supabase.from("property_photos").update({ is_cover: true }).eq("id", photoId);
  if (error) return fail(dbError(error));

  afterChange({ publicPages: true });
  return { ok: true };
}
