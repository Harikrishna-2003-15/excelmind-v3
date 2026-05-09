import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/sheets/:id/versions/:versionId/restore
export async function POST(_req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await prisma.sheet.findFirst({
      where: { id: params.id, file: { userId: user.id } },
    });
    if (!sheet) return NextResponse.json({ error: "Sheet not found" }, { status: 404 });

    const version = await prisma.sheetVersion.findFirst({
      where: { id: params.versionId, sheetId: sheet.id },
    });
    if (!version) return NextResponse.json({ error: "Version not found" }, { status: 404 });

    // Snapshot the current state first (so restore is reversible)
    await prisma.sheetVersion.create({
      data: {
        sheetId: sheet.id,
        userId: user.id,
        label: `Auto-snapshot before restore`,
        fields: sheet.fields,
        rows: sheet.rows,
        rowCount: Array.isArray(sheet.rows) ? sheet.rows.length : 0,
      },
    });

    const updated = await prisma.sheet.update({
      where: { id: sheet.id },
      data: { fields: version.fields, rows: version.rows },
    });

    return NextResponse.json({ sheet: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
