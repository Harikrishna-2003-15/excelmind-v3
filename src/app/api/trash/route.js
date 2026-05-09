import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/trash — list soft-deleted files
export async function GET() {
  try {
    const user = await requireUser();
    const files = await prisma.file.findMany({
      where: { userId: user.id, deletedAt: { not: null } },
      orderBy: { deletedAt: "desc" },
      select: {
        id: true, filename: true, source: true, rowCount: true,
        columnCount: true, deletedAt: true, createdAt: true,
      },
    });
    return NextResponse.json({ files });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/trash/empty — permanently delete everything in trash
export async function POST() {
  try {
    const user = await requireUser();
    const trashed = await prisma.file.findMany({
      where: { userId: user.id, deletedAt: { not: null } },
    });
    for (const f of trashed) {
      if (f.blobUrl) {
        try { await del(f.blobUrl); } catch {}
      }
    }
    await prisma.file.deleteMany({
      where: { userId: user.id, deletedAt: { not: null } },
    });
    return NextResponse.json({ ok: true, deletedCount: trashed.length });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
