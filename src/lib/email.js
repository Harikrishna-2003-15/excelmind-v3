/**
 * Email service. Wraps Resend.
 *
 * If RESEND_API_KEY is not set, calls become no-ops with a console.log
 * so the rest of the app still works. This is intentional — email is
 * optional infrastructure, not a hard dependency.
 */

import { Resend } from "resend";

const FROM_ADDRESS = process.env.EMAIL_FROM || "ExcelMind <onboarding@resend.dev>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

let _client = null;
function client() {
  if (_client) return _client;
  if (!process.env.RESEND_API_KEY) return null;
  _client = new Resend(process.env.RESEND_API_KEY);
  return _client;
}

export function isEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY);
}

async function send(to, subject, html) {
  const c = client();
  if (!c) {
    console.log(`[email:no-op] would have sent to ${to} — subject: ${subject}`);
    return { ok: false, reason: "RESEND_API_KEY not set" };
  }
  try {
    const result = await c.emails.send({ from: FROM_ADDRESS, to, subject, html });
    return { ok: true, id: result.data?.id };
  } catch (err) {
    console.error("[email:error]", err);
    return { ok: false, reason: err.message };
  }
}

/* ───── templates ───── */

function wrapper(title, body, cta) {
  return `
<!DOCTYPE html>
<html><body style="font-family: -apple-system, sans-serif; background: #fafaf9; padding: 32px 0; margin: 0;">
  <div style="max-width: 540px; margin: 0 auto; background: white; border: 1px solid #e7e5e4; border-radius: 12px; overflow: hidden;">
    <div style="padding: 24px 28px; background: linear-gradient(135deg, #7c3aed, #ec4899); color: white;">
      <div style="font-size: 22px; font-family: Georgia, serif;">ExcelMind</div>
      <div style="font-size: 11px; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.85; margin-top: 4px;">AI Enterprise</div>
    </div>
    <div style="padding: 28px;">
      <h2 style="font-family: Georgia, serif; color: #1c1917; margin: 0 0 12px;">${title}</h2>
      <div style="color: #44403c; font-size: 14px; line-height: 1.6;">${body}</div>
      ${cta ? `<div style="margin-top: 24px;"><a href="${cta.href}" style="display: inline-block; padding: 11px 22px; background: #7c3aed; color: white; text-decoration: none; border-radius: 8px; font-weight: 500; font-size: 14px;">${cta.label}</a></div>` : ""}
    </div>
    <div style="padding: 16px 28px; border-top: 1px solid #f5f5f4; color: #a8a29e; font-size: 11px;">
      You're receiving this because you have an ExcelMind account. If this wasn't you, ignore this email.
    </div>
  </div>
</body></html>`;
}

export async function sendInvitationEmail(to, { workspaceName, inviterName, token }) {
  const url = `${APP_URL}/invite/${token}`;
  const html = wrapper(
    "You've been invited",
    `<p><strong>${inviterName}</strong> invited you to join the workspace <strong>${workspaceName}</strong> on ExcelMind.</p>
     <p>Workspaces let you share files, dashboards, and templates with your team.</p>`,
    { href: url, label: "Accept invitation" }
  );
  return send(to, `${inviterName} invited you to ${workspaceName} on ExcelMind`, html);
}

export async function sendCommentNotificationEmail(to, { commenterName, fileName, sheetName, rowIndex, commentText, fileUrl }) {
  const safeText = String(commentText).slice(0, 300).replace(/</g, "&lt;");
  const html = wrapper(
    "New comment on your sheet",
    `<p><strong>${commenterName}</strong> commented on row ${rowIndex + 1} of <strong>${sheetName}</strong> in <em>${fileName}</em>.</p>
     <blockquote style="border-left: 3px solid #7c3aed; padding: 8px 14px; margin: 16px 0; background: #faf5ff; color: #44403c;">${safeText}</blockquote>`,
    { href: fileUrl, label: "Open the sheet" }
  );
  return send(to, `${commenterName} commented in ${fileName}`, html);
}

export async function sendPlanLimitEmail(to, { name, limitType, used, limit }) {
  const messages = {
    AI_QUOTA: `You've used ${used} of ${limit} AI calls this month. Upgrade to Pro for 500/month.`,
    FILE_QUOTA: `You've reached the ${limit}-file limit on your current plan.`,
  };
  const html = wrapper(
    "You're approaching your plan limit",
    `<p>Hi ${name || "there"},</p><p>${messages[limitType] || "You've reached a usage limit."}</p>`,
    { href: `${APP_URL}/settings/plan`, label: "View plans" }
  );
  return send(to, "You've reached a plan limit on ExcelMind", html);
}

export async function sendInviteAcceptedEmail(to, { accepterName, workspaceName }) {
  const html = wrapper(
    "Invitation accepted",
    `<p><strong>${accepterName}</strong> accepted your invitation and joined <strong>${workspaceName}</strong>.</p>`,
    { href: `${APP_URL}/settings/workspaces`, label: "Manage workspace" }
  );
  return send(to, `${accepterName} joined ${workspaceName}`, html);
}
