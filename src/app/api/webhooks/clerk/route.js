import { headers } from "next/headers";
import { Webhook } from "svix";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/**
 * Clerk → our DB sync webhook.
 *
 * Setup:
 *   1. In Clerk dashboard → Webhooks → Add endpoint
 *   2. URL: https://yourdomain.com/api/webhooks/clerk
 *      (for local dev, use ngrok or Clerk's own forwarder)
 *   3. Subscribe to: user.created, user.updated, user.deleted
 *   4. Copy "Signing Secret" → CLERK_WEBHOOK_SECRET in .env.local
 */
export async function POST(req) {
  const secret = process.env.CLERK_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SECRET not set" },
      { status: 500 }
    );
  }

  const h = headers();
  const svixId = h.get("svix-id");
  const svixTimestamp = h.get("svix-timestamp");
  const svixSignature = h.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new NextResponse("Missing svix headers", { status: 400 });
  }

  const body = await req.text();
  const wh = new Webhook(secret);

  let evt;
  try {
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return new NextResponse("Invalid signature", { status: 400 });
  }

  const { type, data } = evt;

  try {
    if (type === "user.created" || type === "user.updated") {
      const email = data.email_addresses?.[0]?.email_address;
      if (!email) {
        return NextResponse.json({ ok: true, skipped: "no email" });
      }
      const name = data.first_name
        ? `${data.first_name} ${data.last_name ?? ""}`.trim()
        : null;

      await prisma.user.upsert({
        where: { clerkId: data.id },
        create: {
          clerkId: data.id,
          email,
          name,
          imageUrl: data.image_url,
        },
        update: { email, name, imageUrl: data.image_url },
      });
    } else if (type === "user.deleted") {
      // Cascade deletes will clean up files, filters, etc.
      await prisma.user
        .delete({ where: { clerkId: data.id } })
        .catch(() => {}); // ignore if user doesn't exist locally
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[/api/webhooks/clerk] error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
