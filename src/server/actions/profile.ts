"use server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { passwordChangeSchema, profileSchema } from "@/lib/validations/landlord";
import { afterChange, dbError, fail, type ActionResult } from "@/server/action-utils";

/** Works for landlords and admins: each can only edit their own profile (RLS + trigger). */
export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone || null })
    .eq("id", user.id);
  if (error) return fail(dbError(error));

  afterChange({ publicPages: false });
  return { ok: true };
}

/**
 * Changes the password through Supabase Auth. The current password is checked
 * first, so someone who finds a logged-in device can't lock the owner out.
 */
export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const parsed = passwordChangeSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const user = await getCurrentUser();
  if (!user) return fail("Please log in again.");

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: parsed.data.currentPassword,
  });
  if (verifyError) return fail("Your current password is incorrect.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    if (error.code === "same_password") return fail("Choose a password different from the current one.");
    if (error.code === "weak_password") return fail("That password is too weak. Try a longer one.");
    return fail("Your password could not be changed. Please try again.");
  }
  return { ok: true };
}
