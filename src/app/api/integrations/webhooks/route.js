import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateWebhookSecret } from "@/lib/webhooks";

export const runtime = "nodejs";

export const VALID_EVENTS = [
  "sheet.row.created",
  "sheet.row.updated",
  "sheet.row.deleted",
  "comment.created",
  "file.created",
  "file.deleted",
];

// GET /api/webhooks
export async function GET() {
  try {
    const user = await requireUser();
    const webhooks = await prisma.webhook.findMany({
      where: { userId: user.id },
      select: {
        id: true, url: true, events: true, active: true,
        fileId: true, failureCount: true, lastFiredAt: true,
        lastStatus: true, createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ webhooks, validEvents: VALID_EVENTS });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/webhooks
export async function POST(req) {
  try {
    const user = await requireUser();
    if (user.plan === "FREE") {
      return NextResponse.json(
        { error: "Webhooks are a Pro feature.", code: "UPGRADE_REQUIRED" },
        { status: 402 }
      );
    }

    const { url, events, fileId } = await req.json();

    if (!url || !/^https?:\/\//i.test(url)) {
      return NextResponse.json({ error: "Valid URL required" }, { status: 400 });
    }
    if (!Array.isArray(events) || !events.length) {
      return NextResponse.json({ error: "At least one event required" }, { status: 400 });
    }
    const invalid = events.filter((e) => !VALID_EVENTS.includes(e));
    if (invalid.length) {
      return NextResponse.json({ error: `Unknown events: ${invalid.join(", ")}` }, { status: 400 });
    }

    if (fileId) {
      const file = await prisma.file.findFirst({ where: { id: fileId, userId: user.id } });
      if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const webhook = await prisma.webhook.create({
      data: {
        userId: user.id,
        fileId: fileId || null,
        url,
        events,
        secret: generateWebhookSecret(),
      },
    });

    return NextResponse.json({ webhook });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
