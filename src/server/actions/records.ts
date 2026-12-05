"use server";

import { z } from "zod";

import { INQUIRY_STATUSES, occupantSchema, paymentSchema } from "@/lib/validations/landlord";
import { afterChange, dbError, fail, landlordContext, type ActionResult } from "@/server/action-utils";

/**
 * Occupants, payment records, and inquiry statuses. All private landlord data:
 * RLS (owns_room / owns_occupant / owns_property) guarantees a landlord can
 * only touch their own rows; a missing row simply means "not yours".
 */

const idSchema = z.uuid();
const invalid = (e: z.ZodError) => fail(e.issues[0]?.message ?? "Please check the form.");

// ---------------------------------------------------------------- occupants
function occupantRow(d: z.output<typeof occupantSchema>) {
  return {
    room_id: d.roomId,
    full_name: d.fullName,
    contact_phone: d.contactPhone || null,
    move_in_date: d.moveInDate,
    move_out_date: d.moveOutDate || null,
    rent_due_day: d.rentDueDay === "" || d.rentDueDay === undefined ? null : d.rentDueDay,
    notes: d.notes || null,
  };
}

export async function saveOccupantAction(id: string | null, input: unknown): Promise<ActionResult> {
  if (id && !idSchema.safeParse(id).success) return fail("Invalid occupant.");
  const parsed = occupantSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { supabase } = await landlordContext();

  const query = id
    ? supabase.from("occupants").update(occupantRow(parsed.data)).eq("id", id).select("id")
    : supabase.from("occupants").insert(occupantRow(parsed.data)).select("id");
  const { data, error } = await query;
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Room or occupant not found.");

  afterChange({ publicPages: true }); // open slots on the listing may change
  return { ok: true };
}

export async function moveOutOccupantAction(id: string, date: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success || !z.iso.date().safeParse(date).success) return fail("Invalid request.");
  const { supabase } = await landlordContext();

  const { data: occupant } = await supabase.from("occupants").select("move_in_date").eq("id", id).maybeSingle();
  if (!occupant) return fail("Occupant not found.");
  if (date < occupant.move_in_date) return fail("Move-out can't be before the move-in date.");

  const { error } = await supabase.from("occupants").update({ move_out_date: date }).eq("id", id);
  if (error) return fail(dbError(error));

  afterChange({ publicPages: true });
  return { ok: true };
}

export async function deleteOccupantAction(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid occupant.");
  const { supabase } = await landlordContext();
  const { data, error } = await supabase.from("occupants").delete().eq("id", id).select("id");
  if (error) {
    return fail(error.code === "23503" ? "This occupant has payment records. Record a move-out instead of deleting." : dbError(error));
  }
  if (!data?.length) return fail("Occupant not found.");
  afterChange({ publicPages: true });
  return { ok: true };
}

// ---------------------------------------------------------------- payments
function paymentRow(d: z.output<typeof paymentSchema>) {
  return {
    occupant_id: d.occupantId,
    kind: d.kind,
    amount: d.amount,
    period_start: d.periodStart,
    period_end: d.periodEnd,
    status: d.status,
    payment_date: d.paymentDate || null,
    notes: d.notes || null,
  };
}

export async function savePaymentAction(id: string | null, input: unknown): Promise<ActionResult> {
  if (id && !idSchema.safeParse(id).success) return fail("Invalid payment.");
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { supabase } = await landlordContext();

  const query = id
    ? supabase.from("payment_records").update(paymentRow(parsed.data)).eq("id", id).select("id")
    : supabase.from("payment_records").insert(paymentRow(parsed.data)).select("id");
  const { data, error } = await query;
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Payment or occupant not found.");

  afterChange({ publicPages: false });
  return { ok: true };
}

export async function markPaymentPaidAction(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid payment.");
  const { supabase } = await landlordContext();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }); // YYYY-MM-DD
  const { data, error } = await supabase
    .from("payment_records")
    .update({ status: "paid", payment_date: today })
    .eq("id", id)
    .select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Payment not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}

export async function deletePaymentAction(id: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return fail("Invalid payment.");
  const { supabase } = await landlordContext();
  const { data, error } = await supabase.from("payment_records").delete().eq("id", id).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Payment not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}

// ---------------------------------------------------------------- inquiries
export async function setInquiryStatusAction(id: string, status: string): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success || !INQUIRY_STATUSES.includes(status as never)) return fail("Invalid request.");
  const { supabase } = await landlordContext();
  // Landlords may only update the status column (column-level grant).
  const { data, error } = await supabase.from("inquiries").update({ status }).eq("id", id).select("id");
  if (error) return fail(dbError(error));
  if (!data?.length) return fail("Inquiry not found.");
  afterChange({ publicPages: false });
  return { ok: true };
}
