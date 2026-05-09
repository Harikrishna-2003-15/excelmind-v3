import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// POST /api/filter-views  → create a saved filter view
export async function POST(req) {
  try {
    const user = await requireUser();
    const { fileId, name, filters, globalLogic } = await req.json();

    if (!fileId || !name || !Array.isArray(filters)) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Verify the user owns the file before saving a view against it
    const file = await prisma.file.findFirst({ where: { id: fileId, userId: user.id } });
    if (!file) return NextResponse.json({ error: "File not found" }, { status: 404 });

    const view = await prisma.filterView.create({
      data: {
        fileId,
        userId: user.id,
        name,
        filters,
        globalLogic: globalLogic === "OR" ? "OR" : "AND",
      },
    });

    return NextResponse.json({ view });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// GET /api/filter-views?fileId=...  → list views for a file
export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const fileId = searchParams.get("fileId");

    const where = { userId: user.id };
    if (fileId) where.fileId = fileId;

    const views = await prisma.filterView.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ views });
  } catch (err) {
    if (err.status === 401) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
