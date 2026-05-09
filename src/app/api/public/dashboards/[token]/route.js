import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/public/dashboards/:token — render a shared dashboard read-only
export async function GET(_req, { params }) {
  try {
    const dashboard = await prisma.dashboard.findFirst({
      where: { shareToken: params.token, isShared: true },
      include: {
        file: {
          include: { sheets: { orderBy: { position: "asc" } } },
        },
      },
    });
    if (!dashboard) return NextResponse.json({ error: "Dashboard not found or private" }, { status: 404 });

    // Use first sheet (or sheetId-matched sheet if config has one)
    const targetSheetId = dashboard.config?.sheetId;
    const sheet = targetSheetId
      ? dashboard.file.sheets.find((s) => s.id === targetSheetId) || dashboard.file.sheets[0]
      : dashboard.file.sheets[0];

    if (!sheet) return NextResponse.json({ error: "No sheet" }, { status: 404 });

    return NextResponse.json({
      dashboard: {
        name: dashboard.name,
        config: dashboard.config,
      },
      sheet: {
        name: sheet.name,
        fields: sheet.fields,
        rows: sheet.rows,
      },
      file: { name: dashboard.file.filename },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
