import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLimits } from "@/lib/plans";
import { sendInvitationEmail } from "@/lib/email";

export const runtime = "nodejs";

// POST /api/invitations  → invite an email to a workspace
export async function POST(req) {
  try {
    const user = await requireUser();
    const { workspaceId, email, role = "MEMBER" } = await req.json();

    if (!workspaceId || !email?.trim()) {
      return NextResponse.json({ error: "workspaceId and email required" }, { status: 400 });
    }

    // Check role
    const ws = await prisma.workspace.findFirst({
      where: { id: workspaceId },
      include: { members: { where: { userId: user.id } } },
    });
    if (!ws) return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    const isOwner = ws.ownerId === user.id;
    const memberRole = ws.members[0]?.role;
    if (!isOwner && memberRole !== "ADMIN") {
      return NextResponse.json({ error: "Only admins can invite members" }, { status: 403 });
    }

    // Member-count limit
    const inviter = await prisma.user.findUnique({ where: { id: user.id } });
    const limits = getLimits(inviter.plan);
    const memberCount = await prisma.workspaceMember.count({ where: { workspaceId } });
    if (limits.workspaceMembers !== -1 && memberCount >= limits.workspaceMembers) {
      return NextResponse.json(
        { error: `Your ${limits.label} plan allows ${limits.workspaceMembers} members per workspace.`, code: "MEMBER_LIMIT" },
        { status: 402 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Skip if already a member
    const existingMember = await prisma.workspaceMember.findFirst({
      where: { workspaceId, user: { email: cleanEmail } },
    });
    if (existingMember) {
      return NextResponse.json({ error: "That user is already a member" }, { status: 409 });
    }

    // Upsert invitation (re-invite if previous was revoked/expired)
    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days

    const invitation = await prisma.invitation.upsert({
      where: { workspaceId_email: { workspaceId, email: cleanEmail } },
      create: { workspaceId, email: cleanEmail, role, invitedBy: user.id, token, expiresAt, status: "PENDING" },
      update: { token, expiresAt, status: "PENDING", role, invitedBy: user.id },
    });

    // Send the email (best-effort — won't fail the request if email isn't configured)
    sendInvitationEmail(cleanEmail, {
      workspaceName: ws.name,
      inviterName: inviter.name || inviter.email,
      token: invitation.token,
    }).catch((e) => console.warn("Email send failed:", e.message));

    return NextResponse.json({ invitation });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// GET /api/invitations?workspaceId=xxx → pending invites for that workspace
export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("workspaceId");
    if (!workspaceId) return NextResponse.json({ error: "workspaceId required" }, { status: 400 });

    const ws = await prisma.workspace.findFirst({
      where: {
        id: workspaceId,
        OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
      },
    });
    if (!ws) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const invitations = await prisma.invitation.findMany({
      where: { workspaceId, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ invitations });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
