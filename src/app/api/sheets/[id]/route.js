import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// Helper: load a sheet AND verify the user owns its parent file in one query
async function loadOwnedSheet(userId, sheetId) {
  return prisma.sheet.findFirst({
    where: { id: sheetId, file: { userId } },
  });
}

/**
 * PATCH /api/sheets/:id
 * Body: { name?, fields?, rows? }
 *
 * Update any combination of name/fields/rows. The client batches changes
 * so we don't fire one request per row edit.
 */
export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await loadOwnedSheet(user.id, params.id);
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const data = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (Array.isArray(body.fields)) data.fields = body.fields;
    if (Array.isArray(body.rows)) data.rows = body.rows;
    if (Array.isArray(body.formatRules)) data.formatRules = body.formatRules;

    if (!Object.keys(data).length) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await prisma.sheet.update({ where: { id: sheet.id }, data });
    return NextResponse.json({ sheet: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/sheets/:id PATCH]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const user = await requireUser();
    const sheet = await loadOwnedSheet(user.id, params.id);
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Don't allow deleting the last sheet of a file
    const count = await prisma.sheet.count({ where: { fileId: sheet.fileId } });
    if (count <= 1) {
      return NextResponse.json({ error: "Cannot delete the last sheet" }, { status: 400 });
    }

    await prisma.sheet.delete({ where: { id: sheet.id } });

    // Re-pack positions so they're contiguous
    const remaining = await prisma.sheet.findMany({
      where: { fileId: sheet.fileId },
      orderBy: { position: "asc" },
    });
    await Promise.all(
      remaining.map((s, i) =>
        s.position === i ? null : prisma.sheet.update({ where: { id: s.id }, data: { position: i } })
      )
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
