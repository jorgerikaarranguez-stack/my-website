import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer for authentication.
 *
 * The role and status always come from the `profiles` table in the database —
 * never from the browser, a cookie value, or user metadata.
 */

export type UserRole = "admin" | "landlord";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  /** Profile picture path in the avatars bucket, or null (initials are shown). */
  avatarPath: string | null;
  role: UserRole;
  status: "active" | "suspended";
};

/** Where each role lands after logging in. */
export function homeFor(role: UserRole): string {
  return role === "admin" ? "/admin" : "/dashboard";
}

/**
 * Returns the logged-in user with their profile, or null.
 * `cache()` makes repeated calls within one request hit the database once.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();

  // getClaims() verifies the session token's signature — unlike getSession(),
  // which only reads the cookie and must not be trusted on the server.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, avatar_path, role, status")
    .eq("id", userId)
    .maybeSingle();

  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone,
    avatarPath: profile.avatar_path,
    role: profile.role as UserRole,
    status: profile.status as CurrentUser["status"],
  };
});

/**
 * Guards a page, layout, or server action. Redirects visitors to /login and
 * users with the wrong role to their own home. Returns the verified user.
 */
export async function requireRole(role: UserRole): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== role) redirect(homeFor(user.role));
  return user;
}

/** Accepts only same-site relative paths, so `?next=` can't redirect off-site. */
export function safeNextPath(next: unknown): string | null {
  if (typeof next !== "string") return null;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  return next;
}
