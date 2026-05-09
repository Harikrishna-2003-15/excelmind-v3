import { NextResponse } from "next/server";
import { Resend } from "resend";
import { requireUser } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * POST /api/share/email
 * Body: { to, subject, body, url, title }
 *
 * Sends a share email from the current user. Falls back to a "mailto:" link
 * if Resend is not configured (handled client-side).
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    const { to, subject, body, url, title } = await req.json();

    if (!to?.trim()) return NextResponse.json({ error: "Recipient required" }, { status: 400 });
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "Email isn't configured. Use the WhatsApp/Copy link options instead, or ask the admin to set RESEND_API_KEY." },
        { status: 503 }
      );
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    const FROM = process.env.EMAIL_FROM || "ExcelMind <onboarding@resend.dev>";

    // Use plain-text body but wrap with a friendly footer
    const html = `
<!DOCTYPE html>
<html><body style="font-family: -apple-system, sans-serif; padding: 20px; background: #fafaf9;">
<div style="max-width: 540px; margin: 0 auto; background: white; padding: 28px; border-radius: 12px; border: 1px solid #e7e5e4;">
  <div style="white-space: pre-wrap; color: #1c1917; font-size: 14px; line-height: 1.6;">${escapeHtml(body)}</div>
  <div style="margin-top: 24px;">
    <a href="${escapeHtml(url)}" style="display: inline-block; padding: 11px 20px; background: #7c3aed; color: white; text-decoration: none; border-radius: 8px; font-weight: 500;">Open ${escapeHtml(title)}</a>
  </div>
  <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #f5f5f4; color: #a8a29e; font-size: 11px;">
    Sent by ${escapeHtml(user.name || user.email)} via ExcelMind AI
  </div>
</div>
</body></html>`;

    const result = await resend.emails.send({
      from: FROM,
      to: to.trim(),
      replyTo: user.email,
      subject: subject || title || "Shared with you",
      html,
    });

    if (result.error) throw new Error(result.error.message);
    return NextResponse.json({ ok: true, id: result.data?.id });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
