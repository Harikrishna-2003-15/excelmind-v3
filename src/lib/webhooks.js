/**
 * Webhook delivery.
 *
 * Fires HTTP POST to user-registered URLs when sheet events happen.
 * Signs payloads with HMAC-SHA256 so receivers can verify authenticity.
 */

import crypto from "crypto";
import { prisma } from "./prisma";

/**
 * Fire webhooks for a given event. Best-effort — never blocks the parent request.
 */
export async function fireWebhooks(userId, fileId, event, payload) {
  try {
    const hooks = await prisma.webhook.findMany({
      where: {
        userId,
        active: true,
        events: { has: event },
        OR: [
          { fileId: null },          // global hooks fire for all files
          { fileId },                // file-scoped hooks
        ],
      },
    });

    if (!hooks.length) return;

    await Promise.allSettled(hooks.map((hook) => deliverWebhook(hook, event, payload)));
  } catch (err) {
    console.error("[webhooks] dispatch error:", err.message);
  }
}

async function deliverWebhook(hook, event, payload) {
  const body = JSON.stringify({
    event,
    timestamp: new Date().toISOString(),
    data: payload,
  });

  // HMAC signature
  const signature = crypto.createHmac("sha256", hook.secret).update(body).digest("hex");

  let status = 0;
  let success = false;
  try {
    const res = await fetch(hook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ExcelMind-Event": event,
        "X-ExcelMind-Signature": `sha256=${signature}`,
        "X-ExcelMind-Webhook-Id": hook.id,
        "User-Agent": "ExcelMind-Webhooks/1.0",
      },
      body,
      signal: AbortSignal.timeout(10000), // 10s timeout
    });
    status = res.status;
    success = res.ok;
  } catch (err) {
    status = 0;
    success = false;
  }

  // Update last-fired status (best effort)
  await prisma.webhook.update({
    where: { id: hook.id },
    data: {
      lastFiredAt: new Date(),
      lastStatus: status,
      failureCount: success ? 0 : { increment: 1 },
      // Auto-disable after 10 consecutive failures
      active: success ? true : (hook.failureCount + 1 < 10),
    },
  }).catch(() => {});
}

/**
 * Generate a webhook secret for signing.
 */
export function generateWebhookSecret() {
  return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}
