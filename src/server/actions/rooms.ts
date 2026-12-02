"use server";

import { z } from "zod";

import { roomSchema } from "@/lib/validations/landlord";
import { afterChange, dbError, fail, landlordContext, type ActionResult } from "@/server/action-utils";

const idSchema = z.uuid();

function toRow(data: z.output<typeof roomSchema>) {
  return {
    name: data.name,
    room_type_id: data.roomTypeId,
    pricing_type: data.pricingType,
    monthly_price: data.monthlyPrice,
    capacity: data.capacity,
    status: data.status,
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

  const { error } = await ctx.supabase.from("rooms").insert({ ...toRow(parsed.data), property_id: propertyId });
  if (error) return fail(error.code === "23505" ? "Another room in this property already has that name." : dbError(error));

  afterChange({ publicPages: true });
  return { ok: true };
}

export async function updateRoomAction(roomId: string, input: unknown): Promise<ActionResult> {
  if (!idSchema.safeParse(roomId).success) return fail("Invalid room.");
  const parsed = roomSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const { supabase } = await landlordContext();

  const { data, error } = await supabase.from("rooms").update(toRow(parsed.data)).eq("id", roomId).select("id");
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
