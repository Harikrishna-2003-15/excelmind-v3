import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function adminCheck(userId, workspaceId) {
  const ws = await prisma.workspace.findFirst({
    where: { id: workspaceId },
    include: { members: { where: { userId } } },
  });
  if (!ws) return { error: "Not found", status: 404 };
  const isOwner = ws.ownerId === userId;
  const role = ws.members[0]?.role;
  if (!isOwner && role !== "ADMIN") return { error: "Only admins can manage members", status: 403 };
  return { workspace: ws, isOwner };
}

// PATCH /api/workspaces/:id/members/:memberId — change role
export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const auth = await adminCheck(user.id, params.id);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { role } = await req.json();
    if (!["ADMIN", "MEMBER", "VIEWER"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    const member = await prisma.workspaceMember.findFirst({
      where: { id: params.memberId, workspaceId: params.id },
    });
    if (!member) return NextResponse.json({ error: "Member not found" }, { status: 404 });

    // Owners cannot have their role downgraded via this route
    if (auth.workspace.ownerId === member.userId) {
      return NextResponse.json({ error: "Cannot change the owner's role" }, { status: 400 });
    }

    const updated = await prisma.workspaceMember.update({
      where: { id: member.id },
      data: { role },
    });
    return NextResponse.json({ member: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE /api/workspaces/:id/members/:memberId
export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const auth = await adminCheck(user.id, params.id);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const member = await prisma.workspaceMember.findFirst({
      where: { id: params.memberId, workspaceId: params.id },
    });
    if (!member) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Cannot remove the owner
    if (auth.workspace.ownerId === member.userId) {
      return NextResponse.json({ error: "Cannot remove the workspace owner" }, { status: 400 });
    }

    await prisma.workspaceMember.delete({ where: { id: member.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
