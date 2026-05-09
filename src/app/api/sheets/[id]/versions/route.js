import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/sheets/:id/versions  → snapshot current state
export async function POST(req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await prisma.sheet.findFirst({
      where: { id: params.id, file: { userId: user.id } },
    });
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { label } = await req.json().catch(() => ({}));
    const rows = sheet.rows || [];

    const version = await prisma.sheetVersion.create({
      data: {
        sheetId: sheet.id,
        userId: user.id,
        label: label?.trim() || null,
        fields: sheet.fields,
        rows: sheet.rows,
        rowCount: Array.isArray(rows) ? rows.length : 0,
      },
    });

    // Keep only the most recent 20 versions per sheet to avoid unbounded growth
    const total = await prisma.sheetVersion.count({ where: { sheetId: sheet.id } });
    if (total > 20) {
      const oldest = await prisma.sheetVersion.findMany({
        where: { sheetId: sheet.id },
        orderBy: { createdAt: "asc" },
        take: total - 20,
      });
      await prisma.sheetVersion.deleteMany({ where: { id: { in: oldest.map((v) => v.id) } } });
    }

    return NextResponse.json({ version });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// GET /api/sheets/:id/versions  → list snapshots
export async function GET(_req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await prisma.sheet.findFirst({
      where: { id: params.id, file: { userId: user.id } },
    });
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const versions = await prisma.sheetVersion.findMany({
      where: { sheetId: sheet.id },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        label: true,
        rowCount: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
      },
    });
    return NextResponse.json({ versions });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
