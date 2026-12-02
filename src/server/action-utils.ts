import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import { refresh, updateTag } from "next/cache";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LISTINGS_TAG } from "@/server/queries/listings";

/** Standard return value of every dashboard server action. */
export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

/**
 * Every landlord action starts here: verifies the role on the server and
 * returns a Supabase client acting as that user (so RLS applies).
 */
export async function landlordContext() {
  const user = await requireRole("landlord");
  if (user.status !== "active") throw new Error("Account suspended");
  const supabase = await createClient();
  return { user, supabase };
}

export async function adminContext() {
  const user = await requireRole("admin");
  const supabase = await createClient();
  return { user, supabase };
}

/** Converts database errors into messages a user can act on. */
export function dbError(error: PostgrestError, fallback = "Something went wrong. Please try again."): string {
  switch (error.code) {
    case "P0001": // RAISE EXCEPTION in our triggers — already written for people
      return error.message;
    case "23505":
      return "That name is already used. Choose a different one.";
    case "23503":
      return "This item has related records (inquiries, occupants, or payments), so it can't be deleted. Archive it instead.";
    case "23514":
      return "Some values are invalid. Please check the form.";
    case "42501":
      return "You don't have permission to do that.";
    default:
      console.error("Database error:", error.code, error.message);
      return fallback;
  }
}

/**
 * Refreshes what the user sees after a change. When the change affects public
 * pages (listings, rooms, prices, photos), the public cache is expired too.
 */
export function afterChange({ publicPages }: { publicPages: boolean }) {
  if (publicPages) updateTag(LISTINGS_TAG);
  refresh();
}
