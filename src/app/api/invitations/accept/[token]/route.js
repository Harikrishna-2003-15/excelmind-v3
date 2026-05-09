import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendInviteAcceptedEmail } from "@/lib/email";

export const runtime = "nodejs";

// GET /api/invitations/accept/:token → preview an invitation (no auth required for preview)
export async function GET(_req, { params }) {
  try {
    const inv = await prisma.invitation.findUnique({
      where: { token: params.token },
      include: {
        workspace: { select: { name: true } },
        inviter: { select: { name: true, email: true } },
      },
    });
    if (!inv) return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
    if (inv.status !== "PENDING") return NextResponse.json({ error: `Invitation has been ${inv.status.toLowerCase()}` }, { status: 410 });
    if (inv.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { id: inv.id }, data: { status: "EXPIRED" } });
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 });
    }
    return NextResponse.json({
      invitation: {
        workspaceName: inv.workspace.name,
        inviterName: inv.inviter.name || inv.inviter.email,
        email: inv.email,
        role: inv.role,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/invitations/accept/:token → accept the invite (logged-in user required)
export async function POST(_req, { params }) {
  try {
    const user = await requireUser();
    const inv = await prisma.invitation.findUnique({
      where: { token: params.token },
      include: { workspace: true, inviter: true },
    });
    if (!inv) return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
    if (inv.status !== "PENDING") return NextResponse.json({ error: "Invitation no longer valid" }, { status: 410 });
    if (inv.expiresAt < new Date()) {
      await prisma.invitation.update({ where: { id: inv.id }, data: { status: "EXPIRED" } });
      return NextResponse.json({ error: "Invitation has expired" }, { status: 410 });
    }

    // Light email check — user must be signed in with the invited email
    if (user.email.toLowerCase() !== inv.email.toLowerCase()) {
      return NextResponse.json(
        { error: `This invitation was sent to ${inv.email}. Please sign in with that email to accept.` },
        { status: 403 }
      );
    }

    // Add member if not already present
    await prisma.workspaceMember.upsert({
      where: { workspaceId_userId: { workspaceId: inv.workspaceId, userId: user.id } },
      create: { workspaceId: inv.workspaceId, userId: user.id, role: inv.role },
      update: { role: inv.role },
    });

    await prisma.invitation.update({
      where: { id: inv.id },
      data: { status: "ACCEPTED" },
    });

    // Notify inviter (in-app + email)
    await prisma.notification.create({
      data: {
        userId: inv.invitedBy,
        type: "invite_accepted",
        title: `${user.name || user.email} joined ${inv.workspace.name}`,
        body: `Your invitation was accepted.`,
        link: `/settings/workspaces`,
      },
    });
    sendInviteAcceptedEmail(inv.inviter.email, {
      accepterName: user.name || user.email,
      workspaceName: inv.workspace.name,
    }).catch(() => {});

    return NextResponse.json({ ok: true, workspaceId: inv.workspaceId });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
