import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/**
 * POST /api/sheets/:id/bulk
 * Body: { op: "delete" | "duplicate" | "set" | "clear", rowIndices: number[], fieldName?: string, value?: any }
 *
 * Bulk operations on rows, applied atomically server-side.
 */
export async function POST(req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await prisma.sheet.findFirst({
      where: { id: params.id, file: { userId: user.id } },
    });
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { op, rowIndices, fieldName, value } = await req.json();
    const rows = Array.isArray(sheet.rows) ? [...sheet.rows] : [];
    const indexSet = new Set(rowIndices);

    let nextRows;
    switch (op) {
      case "delete":
        nextRows = rows.filter((_, i) => !indexSet.has(i));
        break;
      case "duplicate": {
        const duplicates = rows.filter((_, i) => indexSet.has(i)).map((r) => ({ ...r }));
        nextRows = [...rows, ...duplicates];
        break;
      }
      case "set":
        if (!fieldName) return NextResponse.json({ error: "fieldName required for 'set' op" }, { status: 400 });
        nextRows = rows.map((r, i) => indexSet.has(i) ? { ...r, [fieldName]: value } : r);
        break;
      case "clear":
        if (!fieldName) return NextResponse.json({ error: "fieldName required for 'clear' op" }, { status: 400 });
        nextRows = rows.map((r, i) => {
          if (!indexSet.has(i)) return r;
          const copy = { ...r };
          delete copy[fieldName];
          return copy;
        });
        break;
      default:
        return NextResponse.json({ error: "Unknown op" }, { status: 400 });
    }

    const updated = await prisma.sheet.update({
      where: { id: sheet.id },
      data: { rows: nextRows },
    });

    return NextResponse.json({
      sheet: updated,
      affected: rowIndices.length,
      op,
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
