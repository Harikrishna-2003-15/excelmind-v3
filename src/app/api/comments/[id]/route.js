import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const comment = await prisma.comment.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!comment) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { resolved } = await req.json();
    const updated = await prisma.comment.update({
      where: { id: comment.id },
      data: { resolved: Boolean(resolved) },
    });
    return NextResponse.json({ comment: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const comment = await prisma.comment.findFirst({ where: { id: params.id, userId: user.id } });
    if (!comment) return NextResponse.json({ error: "Not found" }, { status: 404 });
    await prisma.comment.delete({ where: { id: comment.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
