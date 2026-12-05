import { z } from "zod";

/**
 * Auth form schemas — used by the browser form (instant feedback) AND the
 * server action (the real check). Rules mirror the database constraints.
 */

const email = z.email("Enter a valid email address.").trim().toLowerCase().max(254);

/** Philippine mobile number: 09XXXXXXXXX or +639XXXXXXXXX. Optional. */
export const phPhone = z
  .string()
  .trim()
  .regex(/^(\+639|09)\d{9}$/, "Use a PH mobile number like 09171234567.")
  .or(z.literal(""))
  .optional();

const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[A-Za-z]/, "Include at least one letter.")
  .regex(/\d/, "Include at least one number.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Enter your full name.")
      .max(100, "Name is too long."),
    email,
    phone: phPhone,
    password,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;

/** Forgot password: just the email to send the reset link to. */
export const forgotPasswordSchema = z.object({ email });

/** New password after opening the reset link (same rules as registration). */
export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
