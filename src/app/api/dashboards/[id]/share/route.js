import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/dashboards/:id/share — toggle share on/off
export async function POST(req, { params }) {
  try {
    const user = await requireUser();
    const dashboard = await prisma.dashboard.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!dashboard) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { share } = await req.json();
    let token = dashboard.shareToken;
    if (share && !token) token = crypto.randomBytes(20).toString("hex");
    if (!share) token = null;

    const updated = await prisma.dashboard.update({
      where: { id: dashboard.id },
      data: { isShared: Boolean(share), shareToken: token },
    });

    return NextResponse.json({ dashboard: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
