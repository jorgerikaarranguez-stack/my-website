"use server";

import { z } from "zod";

import { roomSchema } from "@/lib/validations/landlord";
import { afterChange, dbError, fail, landlordContext, type ActionResult } from "@/server/action-utils";

const idSchema = z.uuid();

/**
 * "Full" is never chosen by hand: it follows the occupants, using the same rule
 * as the database (a whole-room rental is full with 1 person, a bedspace room
 * when every bed is taken). Only "unavailable" (repairs) is a manual choice.
 */
function roomStatus(data: z.output<typeof roomSchema>, activeOccupants: number) {
  if (data.status === "unavailable") return "unavailable" as const;
  const full = data.pricingType === "per_room" ? activeOccupants >= 1 : activeOccupants >= data.capacity;
  return full ? ("occupied" as const) : ("available" as const);
}

function toRow(data: z.output<typeof roomSchema>, activeOccupants: number) {
  return {
    name: data.name,
    room_type_id: data.roomTypeId,
    pricing_type: data.pricingType,
    monthly_price: data.monthlyPrice,
    capacity: data.capacity,
    status: roomStatus(data, activeOccupants),
    description: data.description || null,
  };
}

/** Ownership is enforced by RLS (owns_property); the explicit check gives a clear message. */
async function ownsProperty(ctx: Awaited<ReturnType<typeof landlordContext>>, propertyId: string) {
  const { data } = await ctx.supabase
    .from("properties")
    .select("id")
    .eq("id", propertyId)
    .eq("landlord_id", ctx.user.id)
    .maybeSingle();
  return !!data;
}

export async function createRoomAction(propertyId: string, input: unknown): Promise<ActionResult> {
  if (!idSchema.safeParse(propertyId).success) return fail("Invalid property.");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const ctx = await landlordContext();
  if (!(await ownsProperty(ctx, propertyId))) return fail("Property not found.");

  const { error } = await ctx.supabase.from("rooms").insert({ ...toRow(parsed.data, 0), property_id: propertyId });
  if (error) return fail(error.code === "23505" ? "Another room in this property already has that name." : dbError(error));

  afterChange({ publicPages: true });
  return { ok: true };
}

const roomNamesSchema = z.array(z.string().trim().min(1).max(60)).min(1).max(30);

/**
 * Adds several rooms with the same details (e.g. Room 1 to Room 10). Each one
 * passes the same room rules as a single room; names already used in this
 * property are skipped and reported back instead of failing the whole batch.
 */
export async function createRoomsAction(
  propertyId: string,
  input: unknown,
  names: string[],
): Promise<ActionResult<{ added: number; skipped: string[] }>> {
  if (!idSchema.safeParse(propertyId).success) return fail("Invalid property.");
  const list = roomNamesSchema.safeParse(names);
  if (!list.success) return fail("Choose between 1 and 30 rooms.");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const ctx = await landlordContext();
  if (!(await ownsProperty(ctx, propertyId))) return fail("Property not found.");

  const { data: existing, error: readError } = await ctx.supabase.from("rooms").select("name").eq("property_id", propertyId);
  if (readError) return fail(dbError(readError));
  const taken = new Set((existing ?? []).map((r) => r.name.trim().toLowerCase()));
  const unique = [...new Set(list.data)];
  const skipped = unique.filter((n) => taken.has(n.toLowerCase()));
  const toAdd = unique.filter((n) => !taken.has(n.toLowerCase()));
  if (!toAdd.length) return fail("All of those room names are already used in this property.");

  const rows = [];
  for (const name of toAdd) {
    const one = roomSchema.safeParse({ ...parsed.data, name });
    if (!one.success) return fail(one.error.issues[0]?.message ?? "Please check the form.");
    rows.push({ ...toRow(one.data, 0), property_id: propertyId });
  }
  const { error } = await ctx.supabase.from("rooms").insert(rows);
  if (error) return fail(error.code === "23505" ? "Another room in this property already has one of those names." : dbError(error));

  afterChange({ publicPages: true });
  return { ok: true, data: { added: toAdd.length, skipped } };
}

export async function updateRoomAction(roomId: string, input: unknown): Promise<ActionResult> {
  if (!idSchema.safeParse(roomId).success) return fail("Invalid room.");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const { supabase } = await landlordContext();

  // Current occupants (still living there), so the status matches reality.
  const { count, error: countError } = await supabase
    .from("occupants")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId)
    .is("move_out_date", null);
  if (countError) return fail(dbError(countError));

  const { data, error } = await supabase
    .from("rooms")
    .update(toRow(parsed.data, count ?? 0))
    .eq("id", roomId)
    .select("id");
  if (error) return fail(error.code === "23505" ? "Another room in this property already has that name." : dbError(error));
  if (!data?.length) return fail("Room not found.");

  afterChange({ publicPages: true });
  return { ok: true };
}

export async function archiveRoomAction(roomId: string, archive: boolean): Promise<ActionResult> {
  if (!idSchema.safeParse(roomId).success) return fail("Invalid room.");
  const { supabase } = await landlordContext();

  const { data, error } = await supabase
    .from("rooms")
    .update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", roomId)
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Room not found.");

  afterChange({ publicPages: true });
  return { ok: true };
}

/** Permanent delete — the database blocks it when the room has occupants or payments. */
export async function deleteRoomAction(roomId: string): Promise<ActionResult> {
  if (!idSchema.safeParse(roomId).success) return fail("Invalid room.");
  const { supabase } = await landlordContext();

  const { data, error } = await supabase.from("rooms").delete().eq("id", roomId).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Room not found.");

  afterChange({ publicPages: true });
  return { ok: true };
}
