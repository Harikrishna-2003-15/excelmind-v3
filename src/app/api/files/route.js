import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireUser();
    const files = await prisma.file.findMany({
      where: {
        deletedAt: null,
        OR: [
          { userId: user.id },
          { workspace: { members: { some: { userId: user.id } } } },
        ],
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        filename: true,
        source: true,
        sizeBytes: true,
        rowCount: true,
        columnCount: true,
        detectedDomain: true,
        workspaceId: true,
        userId: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ files });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
