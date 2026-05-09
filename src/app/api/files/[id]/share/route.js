import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/files/:id/share — toggle public sharing
export async function POST(req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { share } = await req.json();
    let token = file.shareToken;
    if (share && !token) token = crypto.randomBytes(20).toString("hex");
    if (!share) token = null;

    const updated = await prisma.file.update({
      where: { id: file.id },
      data: { isShared: Boolean(share), shareToken: token },
    });

    return NextResponse.json({ file: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
