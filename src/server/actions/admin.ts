"use server";

import { z } from "zod";

import type { TablesUpdate } from "@/types/database";
import { adminContext, afterChange, dbError, fail, type ActionResult } from "@/server/action-utils";

/**
 * Admin moderation actions. Each verifies the admin role on the server; the
 * database independently enforces it (is_admin() policies + triggers), and
 * keeps workflow rules such as "a rejection needs a reason".
 */

const idSchema = z.uuid();
const reasonSchema = z
  .string()
  .trim()
  .min(5, "Write a short reason (at least 5 characters).")
  .max(1000, "Keep the reason under 1,000 characters.");

async function updateProperty(id: string, patch: TablesUpdate<"properties">): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid property.");
  const { supabase } = await adminContext();
  const { data, error } = await supabase.from("properties").update(patch).eq("id", id).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Property not found.");
  afterChange({ publicPages: true });
  return { ok: true };
}

export async function approveListingAction(id: string) {
  return updateProperty(id, { status: "published" });
}

export async function rejectListingAction(id: string, reason: string) {
  const parsed = reasonSchema.safeParse(reason);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return updateProperty(id, { status: "rejected", moderation_note: parsed.data });
}

export async function suspendListingAction(id: string, reason: string) {
  const parsed = reasonSchema.safeParse(reason);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  return updateProperty(id, { status: "suspended", moderation_note: parsed.data });
}

/** Lifts a suspension; the listing goes live again (the trigger clears the note). */
export async function reinstateListingAction(id: string) {
  return updateProperty(id, { status: "published" });
}

export async function setFeaturedAction(id: string, featured: boolean) {
  return updateProperty(id, { is_featured: featured });
}

export async function setLandlordStatusAction(id: string, status: "active" | "suspended"): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success || !["active", "suspended"].includes(status)) return fail("Invalid request.");
  const { supabase } = await adminContext();
  // protect_profile_fields() blocks changing admins or yourself.
  const { data, error } = await supabase
    .from("profiles")
    .update({ status })
    .eq("id", id)
    .eq("role", "landlord")
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Landlord not found.");
  afterChange({ publicPages: true }); // their listings appear/disappear
  return { ok: true };
}

const reportUpdateSchema = z.object({
  status: z.enum(["open", "reviewed", "resolved", "dismissed"]),
  note: z.string().trim().max(1000, "Keep the note under 1,000 characters.").optional(),
});

export async function updateReportAction(id: string, input: unknown): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid report.");
  const parsed = reportUpdateSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { supabase } = await adminContext();
  const { data, error } = await supabase
    .from("reports")
    .update({ status: parsed.data.status, resolution_note: parsed.data.note || null })
    .eq("id", id)
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Report not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}

const announcementSchema = z.object({
  title: z.string().trim().min(3, "Use at least 3 characters.").max(150, "Keep the title under 150 characters."),
  body: z.string().trim().min(1, "Write the announcement.").max(5000, "Keep it under 5,000 characters."),
  isPublished: z.boolean(),
});

export async function saveAnnouncementAction(id: string | null, input: unknown): Promise<ActionResult> {
  if (id && !idSchema.safeParse(id).success) return fail("Invalid announcement.");
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { user, supabase } = await adminContext();
  const row = { title: parsed.data.title, body: parsed.data.body, is_published: parsed.data.isPublished };

  const { data, error } = id
    ? await supabase.from("announcements").update(row).eq("id", id).select("id")
    : await supabase.from("announcements").insert({ ...row, created_by: user.id }).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Announcement not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}

export async function setAnnouncementPublishedAction(id: string, published: boolean): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid announcement.");
  const { supabase } = await adminContext();
  const { data, error } = await supabase.from("announcements").update({ is_published: published }).eq("id", id).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Announcement not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}

export async function deleteAnnouncementAction(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid announcement.");
  const { supabase } = await adminContext();
  const { data, error } = await supabase.from("announcements").delete().eq("id", id).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Announcement not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}
