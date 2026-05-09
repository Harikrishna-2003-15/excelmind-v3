import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/trash/:id/restore  → restore a trashed file
export async function POST(_req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id, deletedAt: { not: null } },
    });
    if (!file) return NextResponse.json({ error: "Not found in trash" }, { status: 404 });

    const restored = await prisma.file.update({
      where: { id: file.id },
      data: { deletedAt: null },
    });
    return NextResponse.json({ file: restored });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/trash/:id  → permanent delete (skip the soft-delete safety net)
export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id, deletedAt: { not: null } },
    });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (file.blobUrl) {
      try { await del(file.blobUrl); } catch {}
    }
    await prisma.file.delete({ where: { id: file.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
