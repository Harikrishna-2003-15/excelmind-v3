import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// GET /api/forms?sheetId=xxx
export async function GET(req) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(req.url);
    const sheetId = searchParams.get("sheetId");

    const where = { userId: user.id };
    if (sheetId) where.sheetId = sheetId;

    const forms = await prisma.publicForm.findMany({
      where,
      include: { sheet: { select: { name: true, file: { select: { id: true, filename: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ forms });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/forms
export async function POST(req) {
  try {
    const user = await requireUser();
    const { sheetId, title, description, successMessage, fields } = await req.json();

    if (!sheetId || !title?.trim() || !Array.isArray(fields) || !fields.length) {
      return NextResponse.json({ error: "sheetId, title, and at least one field required" }, { status: 400 });
    }

    // Verify ownership
    const sheet = await prisma.sheet.findFirst({
      where: { id: sheetId, file: { userId: user.id } },
    });
    if (!sheet) return NextResponse.json({ error: "Sheet not found" }, { status: 404 });

    // Validate fields exist on the sheet
    const sheetFieldNames = new Set((sheet.fields || []).map((f) => f.name));
    const invalid = fields.filter((f) => !sheetFieldNames.has(f.name));
    if (invalid.length) {
      return NextResponse.json({ error: `Unknown fields: ${invalid.map((f) => f.name).join(", ")}` }, { status: 400 });
    }

    const token = crypto.randomBytes(20).toString("hex");
    const form = await prisma.publicForm.create({
      data: {
        sheetId,
        userId: user.id,
        title: title.trim(),
        description: description?.trim() || null,
        successMessage: successMessage?.trim() || null,
        fields,
        shareToken: token,
      },
    });

    return NextResponse.json({ form });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
