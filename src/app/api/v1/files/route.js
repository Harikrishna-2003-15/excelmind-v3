import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/apiKeys";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/v1/files
export async function GET(req) {
  try {
    const { user } = await authenticateRequest(req);
    const files = await prisma.file.findMany({
      where: { userId: user.id, deletedAt: null },
      select: {
        id: true, filename: true, source: true, rowCount: true,
        columnCount: true, detectedDomain: true, createdAt: true, updatedAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ files, count: files.length });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: err.message || "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
