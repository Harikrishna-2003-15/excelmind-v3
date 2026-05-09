import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * GET /api/search?q=<query>&limit=50
 *
 * Solves the Excel pain: "I have 30 spreadsheets and can't remember which one
 * contains the customer info I'm looking for." Searches across:
 *   - file names
 *   - sheet names
 *   - row data (text fields)
 */
export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const limit = Math.min(100, Number(searchParams.get("limit") || 50));

    if (!q || q.length < 2) {
      return NextResponse.json({ results: [], counts: { files: 0, sheets: 0, rows: 0 } });
    }

    // Pull all user-accessible files with their sheets
    const files = await prisma.file.findMany({
      where: {
        OR: [
          { userId: user.id },
          { workspace: { members: { some: { userId: user.id } } } },
        ],
      },
      include: {
        sheets: { orderBy: { position: "asc" } },
        workspace: { select: { name: true } },
      },
      take: 200, // cap to avoid blowing up memory
    });

    const results = [];
    const counts = { files: 0, sheets: 0, rows: 0 };

    for (const file of files) {
      // Match on filename
      if (file.filename.toLowerCase().includes(q)) {
        counts.files++;
        results.push({
          kind: "file",
          fileId: file.id,
          fileName: file.filename,
          workspaceName: file.workspace?.name,
          snippet: file.filename,
          score: 100,
        });
      }

      for (const sheet of file.sheets) {
        // Match on sheet name
        if (sheet.name.toLowerCase().includes(q)) {
          counts.sheets++;
          results.push({
            kind: "sheet",
            fileId: file.id,
            fileName: file.filename,
            sheetId: sheet.id,
            sheetName: sheet.name,
            workspaceName: file.workspace?.name,
            snippet: sheet.name,
            score: 80,
          });
        }

        // Match on row data
        const rows = sheet.rows || [];
        const fieldsArr = sheet.fields || [];
        let rowMatchesInThisSheet = 0;

        for (let rowIdx = 0; rowIdx < rows.length && rowMatchesInThisSheet < 5; rowIdx++) {
          const row = rows[rowIdx];
          let matchedField = null;
          let snippet = null;

          for (const f of fieldsArr) {
            const v = String(row[f.name] ?? "").toLowerCase();
            if (v.includes(q)) {
              matchedField = f.name;
              const idx = v.indexOf(q);
              const start = Math.max(0, idx - 20);
              const end = Math.min(v.length, idx + q.length + 20);
              snippet = (start > 0 ? "…" : "") + String(row[f.name]).slice(start, end) + (end < v.length ? "…" : "");
              break;
            }
          }
          if (matchedField) {
            rowMatchesInThisSheet++;
            counts.rows++;
            results.push({
              kind: "row",
              fileId: file.id,
              fileName: file.filename,
              sheetId: sheet.id,
              sheetName: sheet.name,
              workspaceName: file.workspace?.name,
              rowIndex: rowIdx,
              fieldName: matchedField,
              snippet,
              score: 50,
            });
            if (results.length >= limit) break;
          }
        }
        if (results.length >= limit) break;
      }
      if (results.length >= limit) break;
    }

    // Sort by score descending
    results.sort((a, b) => b.score - a.score);

    return NextResponse.json({ results: results.slice(0, limit), counts, query: q });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
