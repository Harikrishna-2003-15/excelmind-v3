import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateRow } from "@/lib/validation";
import { fireWebhooks } from "@/lib/webhooks";

export const runtime = "nodejs";

// GET /api/public/forms/:token  → render form schema
export async function GET(_req, { params }) {
  try {
    const form = await prisma.publicForm.findUnique({
      where: { shareToken: params.token },
      include: { sheet: { select: { name: true, fields: true } } },
    });
    if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });
    if (!form.active) return NextResponse.json({ error: "This form is no longer accepting submissions" }, { status: 410 });

    return NextResponse.json({
      form: {
        title: form.title,
        description: form.description,
        successMessage: form.successMessage,
        fields: form.fields,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST /api/public/forms/:token  → submit a response
export async function POST(req, { params }) {
  try {
    const form = await prisma.publicForm.findUnique({
      where: { shareToken: params.token },
      include: { sheet: true },
    });
    if (!form) return NextResponse.json({ error: "Form not found" }, { status: 404 });
    if (!form.active) return NextResponse.json({ error: "Form not accepting submissions" }, { status: 410 });

    const body = await req.json();
    const submission = body || {};

    // Light validation against the form's exposed fields
    const exposedFieldNames = new Set(form.fields.map((f) => f.name));
    const cleaned = {};
    for (const f of form.fields) {
      if (submission[f.name] !== undefined) cleaned[f.name] = submission[f.name];
    }

    // Validate against sheet field types (use the actual sheet schema)
    const sheetFields = form.sheet.fields || [];
    const validationFields = sheetFields.filter((f) => exposedFieldNames.has(f.name));
    const { ok, errors } = validateRow(cleaned, validationFields);
    if (!ok) {
      return NextResponse.json({ error: "Validation failed", errors }, { status: 400 });
    }

    // Append to sheet
    const existing = Array.isArray(form.sheet.rows) ? form.sheet.rows : [];
    const next = [...existing, cleaned];
    await prisma.sheet.update({
      where: { id: form.sheetId },
      data: { rows: next },
    });

    // Bump submission count
    await prisma.publicForm.update({
      where: { id: form.id },
      data: { submissionCount: { increment: 1 } },
    });

    // Fire webhooks
    fireWebhooks(form.userId, form.sheet.fileId, "sheet.row.created", {
      sheetId: form.sheetId,
      sheetName: form.sheet.name,
      source: "public_form",
      formId: form.id,
      submission: cleaned,
    }).catch(() => {});

    return NextResponse.json({ ok: true, message: form.successMessage });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
