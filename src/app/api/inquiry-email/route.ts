import { timingSafeEqual } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { inquiryEmailPayload, sendInquiryEmail } from "@/server/email/inquiry-email";

/**
 * Called by the database (pg_net trigger on new inquiries) with a shared
 * secret header. Emails the landlord. Anyone else gets 401.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.INQUIRY_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Not set up" }, { status: 503 });

  const given = Buffer.from(request.headers.get("x-webhook-secret") ?? "");
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = inquiryEmailPayload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad payload" }, { status: 400 });

  try {
    await sendInquiryEmail(parsed.data);
  } catch (error) {
    console.error("inquiry-email:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Send failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
