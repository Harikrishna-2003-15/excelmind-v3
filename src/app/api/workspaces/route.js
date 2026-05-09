import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLimits } from "@/lib/plans";

export const runtime = "nodejs";

// GET /api/workspaces — workspaces the user owns or is a member of
export async function GET() {
  try {
    const user = await requireUser();
    const workspaces = await prisma.workspace.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { members: { some: { userId: user.id } } },
        ],
      },
      include: {
        owner: { select: { name: true, email: true } },
        members: {
          include: { user: { select: { name: true, email: true, imageUrl: true } } },
        },
        _count: { select: { files: true, members: true, invitations: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ workspaces });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/workspaces — create a new workspace (Pro+)
export async function POST(req) {
  try {
    const user = await requireUser();
    const limits = getLimits(user.plan);
    if (limits.workspaces === 0) {
      return NextResponse.json(
        { error: "Workspaces are a Pro feature. Upgrade your plan to create one.", code: "UPGRADE_REQUIRED" },
        { status: 402 }
      );
    }

    const owned = await prisma.workspace.count({ where: { ownerId: user.id } });
    if (limits.workspaces !== -1 && owned >= limits.workspaces) {
      return NextResponse.json(
        { error: `Your ${limits.label} plan allows ${limits.workspaces} workspace${limits.workspaces === 1 ? "" : "s"}.`, code: "WORKSPACE_LIMIT" },
        { status: 402 }
      );
    }

    const { name } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: "Name required" }, { status: 400 });

    const ws = await prisma.workspace.create({
      data: {
        name: name.trim(),
        ownerId: user.id,
        members: { create: { userId: user.id, role: "ADMIN" } },
      },
      include: { members: true },
    });
    return NextResponse.json({ workspace: ws });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
