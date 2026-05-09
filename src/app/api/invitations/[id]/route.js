import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// DELETE /api/invitations/:id → revoke
export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const inv = await prisma.invitation.findFirst({
      where: { id: params.id },
      include: { workspace: { include: { members: { where: { userId: user.id } } } } },
    });
    if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const isOwner = inv.workspace.ownerId === user.id;
    const role = inv.workspace.members[0]?.role;
    if (!isOwner && role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can revoke invitations" }, { status: 403 });
    }

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { status: "REVOKED" },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
