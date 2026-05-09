import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function loadWithRole(userId, workspaceId) {
  const ws = await prisma.workspace.findFirst({
    where: { id: workspaceId },
    include: { members: { where: { userId } } },
  });
  if (!ws) return { workspace: null, role: null };
  if (ws.ownerId === userId) return { workspace: ws, role: "OWNER" };
  return { workspace: ws, role: ws.members[0]?.role || null };
}

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const { workspace, role } = await loadWithRole(user.id, params.id);
    if (!workspace) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (role !== "OWNER" && role !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can rename workspaces" }, { status: 403 });
    }

    const { name } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });

    const updated = await prisma.workspace.update({
      where: { id: workspace.id },
      data: { name: name.trim() },
    });
    return NextResponse.json({ workspace: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const { workspace, role } = await loadWithRole(user.id, params.id);
    if (!workspace) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (role !== "OWNER") return NextResponse.json({ error: "Only the owner can delete a workspace" }, { status: 403 });

    await prisma.workspace.delete({ where: { id: workspace.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
