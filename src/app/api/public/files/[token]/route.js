import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/public/files/:token — render a shared file read-only
export async function GET(_req, { params }) {
  try {
    const file = await prisma.file.findFirst({
      where: { shareToken: params.token, isShared: true },
      include: {
        sheets: { orderBy: { position: "asc" } },
        user: { select: { name: true, email: true } },
      },
    });
    if (!file) return NextResponse.json({ error: "File not found or not shared" }, { status: 404 });

    return NextResponse.json({
      file: {
        id: file.id,
        filename: file.filename,
        source: file.source,
        rowCount: file.rowCount,
        columnCount: file.columnCount,
        detectedDomain: file.detectedDomain,
        sharedBy: file.user.name || file.user.email,
        createdAt: file.createdAt,
      },
      sheets: file.sheets.map((s) => ({
        id: s.id,
        name: s.name,
        fields: s.fields,
        rows: s.rows,
      })),
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
