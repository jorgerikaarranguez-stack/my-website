import { z } from "zod";

import { phPhone } from "@/lib/validations/auth";

/**
 * Landlord dashboard form schemas. Each mirrors the database constraints so
 * mistakes are caught in the form before they reach the database (which
 * still enforces everything on its own).
 */

const optionalText = (max: number, message: string) => z.string().trim().max(max, message).optional().or(z.literal(""));
const isoDate = z.iso.date("Choose a date.");
const optionalIsoDate = z.iso.date().or(z.literal("")).optional();

export const propertySchema = z.object({
  name: z.string().trim().min(3, "Use at least 3 characters.").max(120, "Keep the name under 120 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Describe the place in at least 20 characters.")
    .max(5000, "Keep it under 5,000 characters."),
  barangayId: z.coerce.number({ error: "Choose a barangay." }).int().positive("Choose a barangay."),
  streetAddress: z.string().trim().min(3, "Enter the street, purok, or landmark.").max(200, "Too long."),
  houseRules: optionalText(3000, "Keep house rules under 3,000 characters."),
  contactName: optionalText(100, "Too long."),
  contactPhone: phPhone,
  contactEmail: z.email("Enter a valid email address.").trim().toLowerCase().max(254).or(z.literal("")).optional(),
  facebookUrl: z
    .string()
    .trim()
    .regex(/^https:\/\/(www\.|m\.)?(facebook\.com|fb\.com|m\.me)\/.+/i, "Use a facebook.com, fb.com, or m.me link.")
    .max(300)
    .or(z.literal(""))
    .optional(),
  amenityIds: z.array(z.number().int().positive()).max(30).default([]),
});

export type PropertyInput = z.input<typeof propertySchema>;

/** Fields whose change sends a published listing back to review (decision #3). */
export const REVIEW_FIELDS = ["name", "description", "barangayId", "streetAddress", "houseRules"] as const;

export const roomSchema = z.object({
  name: z.string().trim().min(1, "Enter a room name or number.").max(60, "Too long."),
  roomTypeId: z.coerce.number({ error: "Choose a room type." }).int().positive("Choose a room type."),
  pricingType: z.enum(["per_room", "per_bed"], { error: "Choose how the price is charged." }),
  monthlyPrice: z.coerce
    .number({ error: "Enter the monthly price." })
    .positive("Price must be more than ₱0.")
    .max(999999, "That price is too high."),
  capacity: z.coerce.number({ error: "Enter the capacity." }).int("Use a whole number.").min(1, "At least 1.").max(20, "At most 20."),
  status: z.enum(["available", "occupied", "unavailable"]),
  description: optionalText(1000, "Keep it under 1,000 characters."),
});

export type RoomInput = z.input<typeof roomSchema>;

export const occupantSchema = z
  .object({
    roomId: z.uuid("Choose a room."),
    fullName: z.string().trim().min(2, "Enter the occupant's name.").max(100, "Too long."),
    contactPhone: phPhone,
    moveInDate: isoDate,
    moveOutDate: optionalIsoDate,
    /** Day of the month rent is due (1-28); empty = use the move-in day. */
    rentDueDay: z
      .union([z.literal(""), z.coerce.number().int("Use a whole number.").min(1, "Use 1 to 28.").max(28, "Use 1 to 28.")])
      .optional(),
    notes: optionalText(500, "Keep notes under 500 characters."),
  })
  .refine((v) => !v.moveOutDate || v.moveOutDate >= v.moveInDate, {
    path: ["moveOutDate"],
    message: "Move-out can't be before move-in.",
  });

export type OccupantInput = z.input<typeof occupantSchema>;

export const PAYMENT_KINDS = ["rent", "deposit", "advance", "electricity", "water", "other"] as const;
export type PaymentKind = (typeof PAYMENT_KINDS)[number];
export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  rent: "Rent",
  deposit: "Deposit",
  advance: "Advance rent",
  electricity: "Electricity",
  water: "Water",
  other: "Other",
};

export const paymentSchema = z
  .object({
    occupantId: z.uuid("Choose who paid."),
    kind: z.enum(PAYMENT_KINDS).default("rent"),
    amount: z.coerce.number({ error: "Enter the amount." }).positive("Amount must be more than ₱0.").max(999999, "Too high."),
    periodStart: isoDate,
    periodEnd: isoDate,
    status: z.enum(["paid", "pending", "overdue"]),
    paymentDate: optionalIsoDate,
    notes: optionalText(500, "Keep notes under 500 characters."),
  })
  .refine((v) => v.periodEnd >= v.periodStart, { path: ["periodEnd"], message: "End must be on or after the start." })
  .refine((v) => v.status !== "paid" || !!v.paymentDate, {
    path: ["paymentDate"],
    message: "Enter the date it was paid.",
  });

export type PaymentInput = z.input<typeof paymentSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(100, "Too long."),
  phone: phPhone,
});

export type ProfileInput = z.input<typeof profileSchema>;

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Use at least 8 characters.")
      .max(72, "Use at most 72 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/\d/, "Include at least one number."),
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match." })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from the current one.",
  });

export type PasswordChangeInput = z.input<typeof passwordChangeSchema>;

export const INQUIRY_STATUSES = ["new", "responded", "resolved", "archived"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
