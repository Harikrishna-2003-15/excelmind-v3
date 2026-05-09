import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const key = await prisma.apiKey.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!key) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.apiKey.update({
      where: { id: key.id },
      data: { revokedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
