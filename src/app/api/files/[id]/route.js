import { NextResponse } from "next/server";
import { del } from "@vercel/blob";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 30;

async function parseBlob(url, filename) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not fetch file from storage");
  const arrayBuffer = await res.arrayBuffer();
  const isCSV = filename.toLowerCase().endsWith(".csv");
  if (isCSV) {
    const text = new TextDecoder().decode(arrayBuffer);
    const result = Papa.parse(text, { header: true, skipEmptyLines: true, dynamicTyping: true });
    return { rows: result.data, columns: result.meta.fields || [] };
  }
  const wb = XLSX.read(arrayBuffer, { type: "array", cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(ws, { defval: null });
  const columns = rows.length ? Object.keys(rows[0]) : [];
  return { rows, columns };
}

export async function GET(_req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: user.id },
          { workspace: { members: { some: { userId: user.id } } } },
        ],
      },
      include: {
        sheets: { orderBy: { position: "asc" } },
        filterViews: { orderBy: { createdAt: "desc" } },
        dashboards: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Both UPLOAD and TEMPLATE files now have real Sheet rows
    // (uploads create them at upload time as of v9). For older uploads that don't
    // have sheets yet, fall back to parsing the blob.
    if (file.source === "UPLOAD" && (!file.sheets || file.sheets.length === 0) && file.blobUrl) {
      const { rows, columns } = await parseBlob(file.blobUrl, file.filename);
      const types = file.schema || {};
      const fields = columns.map((name) => ({
        id: `f_${name.replace(/[^a-zA-Z0-9_]/g, "_")}`,
        name,
        type: types[name] === "empty" ? "text" : (types[name] || "text"),
        required: false,
      }));

      // Backfill: create a real Sheet row for legacy uploaded files so future ops work
      const sheet = await prisma.sheet.create({
        data: {
          fileId: file.id,
          name: file.filename.replace(/\.(xlsx|xls|csv)$/i, "") || "Sheet 1",
          position: 0,
          fields,
          rows,
          formatRules: [],
        },
      });

      return NextResponse.json({
        file,
        sheets: [sheet],
        filterViews: file.filterViews,
        dashboards: file.dashboards,
        types,
        profile: file.profile,
        domain: file.detectedDomain,
      });
    }

    return NextResponse.json({
      file,
      sheets: file.sheets,
      filterViews: file.filterViews,
      dashboards: file.dashboards,
      types: file.schema || {},
      profile: file.profile,
      domain: file.detectedDomain,
    });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/files/:id] GET error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({
      where: { id: params.id, userId: user.id },
    });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Soft-delete: move to trash. Permanent delete is via /api/trash/:id (or auto after 30 days).
    const { searchParams } = new URL(req.url);
    const permanent = searchParams.get("permanent") === "true";

    if (permanent) {
      if (file.blobUrl) {
        try { await del(file.blobUrl); } catch (e) { console.warn("Blob delete failed:", e.message); }
      }
      await prisma.file.delete({ where: { id: file.id } });
    } else {
      await prisma.file.update({
        where: { id: file.id },
        data: { deletedAt: new Date() },
      });
    }

    return NextResponse.json({ ok: true, permanent });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req, { params }) {
  try {
    const user = await requireUser();
    const file = await prisma.file.findFirst({ where: { id: params.id, userId: user.id } });
    if (!file) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json();
    const data = {};
    if (typeof body.filename === "string" && body.filename.trim()) data.filename = body.filename.trim();

    // Move to / out of a workspace
    if (body.workspaceId !== undefined) {
      if (body.workspaceId === null) {
        data.workspaceId = null;
      } else {
        // Verify user is a member of that workspace
        const ws = await prisma.workspace.findFirst({
          where: {
            id: body.workspaceId,
            OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
          },
        });
        if (!ws) return NextResponse.json({ error: "Not a member of that workspace" }, { status: 403 });
        data.workspaceId = body.workspaceId;
      }
    }

    if (!Object.keys(data).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    const updated = await prisma.file.update({ where: { id: file.id }, data });
    return NextResponse.json({ file: updated });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
