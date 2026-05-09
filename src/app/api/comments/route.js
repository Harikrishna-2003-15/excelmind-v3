import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/comments?sheetId=xxx
export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const sheetId = searchParams.get("sheetId");
    if (!sheetId) return NextResponse.json({ error: "sheetId required" }, { status: 400 });

    // Verify access: file owner OR workspace member
    const sheet = await prisma.sheet.findFirst({
      where: {
        id: sheetId,
        file: {
          OR: [
            { userId: user.id },
            { workspace: { members: { some: { userId: user.id } } } },
          ],
        },
      },
    });
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const comments = await prisma.comment.findMany({
      where: { sheetId },
      include: { user: { select: { name: true, imageUrl: true, email: true } } },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ comments });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/comments
export async function POST(req) {
  try {
    const user = await requireUser();
    const { sheetId, rowIndex, fieldName, text } = await req.json();

    if (!sheetId || rowIndex === undefined || !text?.trim()) {
      return NextResponse.json({ error: "sheetId, rowIndex, text required" }, { status: 400 });
    }

    // Verify access: user owns the file OR is a member of the file's workspace
    const sheet = await prisma.sheet.findFirst({
      where: {
        id: sheetId,
        file: {
          OR: [
            { userId: user.id },
            { workspace: { members: { some: { userId: user.id } } } },
          ],
        },
      },
      include: { file: { include: { user: true } } },
    });
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const comment = await prisma.comment.create({
      data: {
        sheetId,
        rowIndex,
        fieldName: fieldName || null,
        userId: user.id,
        text: text.trim(),
      },
      include: { user: { select: { name: true, imageUrl: true, email: true } } },
    });

    // Notify file owner (if commenter isn't the owner)
    if (sheet.file.userId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: sheet.file.userId,
          type: "comment",
          title: `${user.name || user.email} commented on ${sheet.file.filename}`,
          body: text.trim().slice(0, 200),
          link: `/?fileId=${sheet.fileId}&sheetId=${sheetId}&row=${rowIndex}`,
          meta: { sheetId, rowIndex, fileId: sheet.fileId },
        },
      });
      // Email best-effort
      try {
        const { sendCommentNotificationEmail } = await import("@/lib/email");
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
        sendCommentNotificationEmail(sheet.file.user.email, {
          commenterName: user.name || user.email,
          fileName: sheet.file.filename,
          sheetName: sheet.name,
          rowIndex,
          commentText: text.trim(),
          fileUrl: `${appUrl}/?fileId=${sheet.fileId}&sheetId=${sheetId}&row=${rowIndex}`,
        }).catch(() => {});
      } catch {}
    }

    return NextResponse.json({ comment });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
