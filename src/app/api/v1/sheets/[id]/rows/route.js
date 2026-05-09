import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/apiKeys";
import { prisma } from "@/lib/prisma";
import { fireWebhooks } from "@/lib/webhooks";

export const runtime = "nodejs";

async function loadOwned(userId, sheetId) {
  return prisma.sheet.findFirst({
    where: { id: sheetId, file: { userId, deletedAt: null } },
    include: { file: true },
  });
}

// GET /api/v1/sheets/:id/rows?limit=100&offset=0
export async function GET(req, { params }) {
  try {
    const { user } = await authenticateRequest(req);
    const sheet = await loadOwned(user.id, params.id);
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const limit = Math.min(1000, Number(searchParams.get("limit") || 100));
    const offset = Math.max(0, Number(searchParams.get("offset") || 0));

    const rows = (sheet.rows || []).slice(offset, offset + limit);
    return NextResponse.json({
      sheet: { id: sheet.id, name: sheet.name, fields: sheet.fields },
      rows,
      pagination: {
        offset, limit,
        total: (sheet.rows || []).length,
        hasMore: offset + limit < (sheet.rows || []).length,
      },
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: err.message || "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/v1/sheets/:id/rows  → append new row(s)
export async function POST(req, { params }) {
  try {
    const { user, scopes } = await authenticateRequest(req);
    if (!scopes.includes("write") && !scopes.includes("admin")) {
      return NextResponse.json({ error: "API key lacks write scope" }, { status: 403 });
    }
    const sheet = await loadOwned(user.id, params.id);
    if (!sheet) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const incoming = Array.isArray(body) ? body : (body.rows ? body.rows : [body]);
    if (!incoming.length) return NextResponse.json({ error: "No rows provided" }, { status: 400 });

    const existing = Array.isArray(sheet.rows) ? sheet.rows : [];
    const next = [...existing, ...incoming];

    const updated = await prisma.sheet.update({
      where: { id: sheet.id },
      data: { rows: next },
    });

    // Fire webhooks (best-effort, async)
    fireWebhooks(user.id, sheet.fileId, "sheet.row.created", {
      sheetId: sheet.id,
      sheetName: sheet.name,
      addedRows: incoming.length,
      newTotal: next.length,
    }).catch(() => {});

    return NextResponse.json({
      added: incoming.length,
      total: next.length,
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: err.message || "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
