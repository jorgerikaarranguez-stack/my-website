import "server-only";

import nodemailer from "nodemailer";
import { z } from "zod";

import { siteConfig, siteUrl } from "@/lib/constants";

/** What the database sends when a new inquiry arrives (see supabase/proposals/P-inquiry-email.sql). */
export const inquiryEmailPayload = z.object({
  to: z.email(),
  landlordName: z.string().max(200).nullish(),
  propertyName: z.string().max(200),
  roomName: z.string().max(100).nullish(),
  fromName: z.string().max(200),
  fromEmail: z.string().max(254).nullish(),
  fromPhone: z.string().max(30).nullish(),
  message: z.string().max(5000),
});
export type InquiryEmailPayload = z.infer<typeof inquiryEmailPayload>;

/** Removes line breaks so visitor text can't add email headers (used in the subject and names). */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/** Plain-text email (no HTML, so visitor text can't add links or styling). */
export function buildInquiryEmail(p: InquiryEmailPayload) {
  const lines = [
    `Hi ${oneLine(p.landlordName || "there")},`,
    "",
    `You have a new inquiry for ${oneLine(p.propertyName)}${p.roomName ? ` (${oneLine(p.roomName)})` : ""}.`,
    "",
    `From: ${oneLine(p.fromName)}`,
    p.fromPhone ? `Mobile: ${oneLine(p.fromPhone)}` : null,
    p.fromEmail ? `Email: ${oneLine(p.fromEmail)}` : null,
    "",
    "Message:",
    p.message,
    "",
    `Reply to them directly, then mark it as responded in your dashboard: ${siteUrl}/dashboard/inquiries`,
    "",
    `${siteConfig.name}, boarding houses in ${siteConfig.city}`,
  ].filter((l) => l !== null);

  const replyTo = p.fromEmail && z.email().safeParse(p.fromEmail).success ? p.fromEmail : undefined;
  return {
    subject: oneLine(`New inquiry for ${p.propertyName} from ${p.fromName}`).slice(0, 200),
    text: lines.join("\n"),
    replyTo,
  };
}

/** Sends through the same Gmail account Supabase uses for password emails. */
export async function sendInquiryEmail(p: InquiryEmailPayload): Promise<void> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error("Email is not set up (GMAIL_USER / GMAIL_APP_PASSWORD missing).");

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  const mail = buildInquiryEmail(p);
  await transport.sendMail({
    from: { name: siteConfig.name, address: user },
    to: p.to,
    replyTo: mail.replyTo,
    subject: mail.subject,
    text: mail.text,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
}
