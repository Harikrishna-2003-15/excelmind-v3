import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

/**
 * GET /api/files/:id/export
 * Returns a multi-sheet .xlsx with one worksheet per sheet in the file.
 * Works for both TEMPLATE files (uses Sheet records) and UPLOAD files
 * (which only have one parsed worksheet — but we'd typically just download
 * the original blob in that case).
 */
export async function GET(_req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id },
      include: { sheets: { orderBy: { position: "asc" } } },
    });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (file.source !== "TEMPLATE" || !file.sheets.length) {
      return NextResponse.json(
        { error: "Multi-sheet export only available for template-created files" },
        { status: 400 }
      );
    }

    const wb = XLSX.utils.book_new();

    for (const sheet of file.sheets) {
      const fields = sheet.fields || [];
      const rows = sheet.rows || [];
      const columns = fields.map((f) => f.name);

      // Build array-of-arrays so we control column order
      const aoa = [columns];
      for (const row of rows) {
        aoa.push(columns.map((c) => row[c] ?? ""));
      }

      const ws = XLSX.utils.aoa_to_sheet(aoa);

      // Excel sheet names: max 31 chars, no special chars
      const safeName = sheet.name.replace(/[\\/?*[\]:]/g, "_").slice(0, 31) || "Sheet";
      XLSX.utils.book_append_sheet(wb, ws, safeName);
    }

    const buffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });

    await prisma.usageLog.create({
      data: {
        userId: user.id,
        event: "export",
        meta: { fileId: file.id, sheetCount: file.sheets.length, format: "xlsx" },
      },
    });

    const safeFilename = file.filename.replace(/[^\w.-]/g, "_") || "export";
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${safeFilename}.xlsx"`,
      },
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/files/:id/export]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
