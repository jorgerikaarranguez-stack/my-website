"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import { AVATAR_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { dbError, fail, type ActionResult } from "@/server/action-utils";

/**
 * Profile pictures, for admins and landlords alike. The browser uploads the
 * (already shrunk) file straight to the avatars bucket; storage policies only
 * allow `{userId}/…`. These actions point the profile at it, or clear it, and
 * remove the previous file.
 */

const pathSchema = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/);

async function context() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Not logged in");
  return { user, supabase: await createClient() };
}

export async function setAvatarAction(path: unknown): Promise<ActionResult> {
  const parsed = pathSchema.safeParse(path);
  if (!parsed.success) return fail("Invalid picture.");
  const { user, supabase } = await context();
  if (!parsed.data.startsWith(`${user.id}/`)) return fail("Invalid picture location.");

  const { error } = await supabase.from("profiles").update({ avatar_path: parsed.data }).eq("id", user.id);
  if (error) {
    await supabase.storage.from(AVATAR_BUCKET).remove([parsed.data]);
    return fail(dbError(error, "The picture could not be saved."));
  }
  if (user.avatarPath && user.avatarPath !== parsed.data) {
    await supabase.storage.from(AVATAR_BUCKET).remove([user.avatarPath]);
  }
  refresh();
  return { ok: true };
}

export async function removeAvatarAction(): Promise<ActionResult> {
  const { user, supabase } = await context();
  if (!user.avatarPath) return { ok: true };
  const { error } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", user.id);
  if (error) return fail(dbError(error, "The picture could not be removed."));
  await supabase.storage.from(AVATAR_BUCKET).remove([user.avatarPath]);
  refresh();
  return { ok: true };
}
