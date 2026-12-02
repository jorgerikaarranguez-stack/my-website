"use server";

import type { PostgrestError } from "@supabase/supabase-js";

import { createPublicClient } from "@/lib/supabase/public";
import { inquirySchema, reportSchema } from "@/lib/validations/contact";

export type ContactResult = { ok: true } | { ok: false; error: string };

/** Turns database errors into messages a visitor can act on. */
function friendlyError(error: PostgrestError, fallback: string): string {
  if (error.code === "P0429") return error.message; // rate limit (written for visitors)
  if (error.code === "42501") return "This listing is no longer accepting messages.";
  if (error.message.includes("does not belong")) return "Please choose a room from this listing.";
  console.error("contact action:", error.code, error.message);
  return fallback;
}

/**
 * Visitor inquiry. Runs as an anonymous visitor: RLS only allows inserting
 * into PUBLISHED listings, and only the form columns.
 */
export async function sendInquiryAction(input: unknown): Promise<ContactResult> {
  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { website, propertyId, roomId, fullName, email, phone, message } = parsed.data;

  // Honeypot filled → pretend it worked so bots learn nothing.
  if (website) return { ok: true };

  const { error } = await createPublicClient()
    .from("inquiries")
    .insert({
      property_id: propertyId,
      room_id: roomId || null,
      full_name: fullName,
      email: email || null,
      phone: phone || null,
      message,
    });

  if (error) return { ok: false, error: friendlyError(error, "Your message could not be sent. Please try again.") };
  return { ok: true };
}

export async function sendReportAction(input: unknown): Promise<ContactResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { website, propertyId, reason, description, reporterEmail } = parsed.data;
  if (website) return { ok: true };

  const { error } = await createPublicClient()
    .from("reports")
    .insert({ property_id: propertyId, reason, description, reporter_email: reporterEmail || null });

  if (error) return { ok: false, error: friendlyError(error, "Your report could not be sent. Please try again.") };
  return { ok: true };
}
