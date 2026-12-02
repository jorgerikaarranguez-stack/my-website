import { z } from "zod";

import { phPhone } from "@/lib/validations/auth";

/**
 * Hidden "honeypot" field: invisible to people, but spam bots fill in every
 * input. Any value means the submission is silently ignored.
 */
const honeypot = z.string().max(0).optional().or(z.string().transform(() => "__bot__"));

const optionalEmail = z
  .email("Enter a valid email address.")
  .trim()
  .toLowerCase()
  .max(254)
  .or(z.literal(""))
  .optional();

export const inquirySchema = z
  .object({
    propertyId: z.uuid(),
    roomId: z.uuid().or(z.literal("")).optional(),
    fullName: z.string().trim().min(2, "Enter your name.").max(100, "Name is too long."),
    email: optionalEmail,
    phone: phPhone,
    message: z
      .string()
      .trim()
      .min(10, "Write at least 10 characters.")
      .max(2000, "Keep your message under 2,000 characters."),
    website: honeypot,
  })
  .refine((v) => v.email || v.phone, {
    path: ["email"],
    message: "Leave an email or a mobile number so the landlord can reply.",
  });

export type InquiryInput = z.input<typeof inquirySchema>;

export const REPORT_REASONS = {
  misleading_info: "Misleading information",
  fake_listing: "Fake or non-existent listing",
  inappropriate_content: "Inappropriate content",
  scam_suspected: "Suspected scam",
  other: "Something else",
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export const reportSchema = z.object({
  propertyId: z.uuid(),
  reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], {
    error: "Choose a reason.",
  }),
  description: z
    .string()
    .trim()
    .min(10, "Describe the problem in at least 10 characters.")
    .max(2000, "Keep it under 2,000 characters."),
  reporterEmail: optionalEmail,
  website: honeypot,
});

export type ReportInput = z.input<typeof reportSchema>;
