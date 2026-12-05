"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentUser, homeFor, safeNextPath, type UserRole } from "@/lib/auth";
import { siteUrl } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";

export type AuthActionResult = { error: string } | undefined;

/** Landlord self-registration. The database trigger forces the role to 'landlord'. */
export async function registerAction(input: unknown): Promise<AuthActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { fullName, email, phone, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone: phone || null } },
  });

  if (error) {
    if (error.code === "user_already_exists") {
      return { error: "An account with this email already exists. Try logging in." };
    }
    if (error.code === "weak_password") {
      return { error: "That password is too weak. Try a longer one." };
    }
    if (error.status === 429) {
      return { error: "Too many attempts. Please wait a few minutes and try again." };
    }
    console.error("registerAction:", error.code, error.message);
    return { error: "We couldn't create your account. Please try again." };
  }

  if (!data.session) {
    // Happens only if "Confirm email" is switched back on in Supabase.
    return { error: "Check your email to confirm your account, then log in." };
  }

  redirect("/dashboard");
}

export async function loginAction(input: unknown, next?: string): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    if (error.status === 429) {
      return { error: "Too many attempts. Please wait a few minutes and try again." };
    }
    // Same message for wrong email or wrong password (don't reveal which accounts exist).
    return { error: "Incorrect email or password." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  const home = homeFor((profile?.role as UserRole) ?? "landlord");
  const target = safeNextPath(next);
  // Only follow `next` if it points inside the area this role may use.
  const allowed = target && (target === home || target.startsWith(`${home}/`));
  redirect(allowed ? target : home);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** The address this request came in on (so preview sites link back to themselves). */
async function currentOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return siteUrl;
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export type ForgotPasswordResult = { error: string } | { sent: true };

/**
 * Sends a password reset email. Always reports "sent" for a valid email, so the
 * form never reveals which emails have accounts.
 */
export async function requestPasswordResetAction(input: unknown): Promise<ForgotPasswordResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await currentOrigin()}/auth/confirm?next=/reset-password`,
  });
  if (error) {
    if (error.status === 429) {
      return { error: "Too many emails were sent. Please wait a few minutes and try again." };
    }
    console.error("requestPasswordResetAction:", error.code, error.message);
  }
  return { sent: true };
}

/** Saves the new password for the person who opened the reset link, then opens their dashboard. */
export async function updatePasswordAction(input: unknown): Promise<AuthActionResult> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const user = await getCurrentUser();
  if (!user) {
    return { error: "This reset link has expired. Ask for a new one on the Forgot password page." };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") {
      return { error: "Choose a password that is different from your old one." };
    }
    if (error.code === "weak_password") {
      return { error: "That password is too weak. Try a longer one." };
    }
    console.error("updatePasswordAction:", error.code, error.message);
    return { error: "We couldn't save your new password. Please try again." };
  }
  redirect(homeFor(user.role));
}
