import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { BUILTIN_BY_KEY } from "@/lib/templates";
import { checkFileQuota } from "@/lib/plans";

export const runtime = "nodejs";

/**
 * POST /api/files/from-template
 * Body: { fileName, templateKey?, customTemplate?: { name, fields }, userTemplateId? }
 *
 * Creates a new File (source: TEMPLATE) with one initial Sheet seeded from the chosen template.
 * The user can add more sheets afterward via /api/sheets.
 */
export async function POST(req) {
  try {
    const user = await requireUser();
    try { await checkFileQuota(user); } catch (qe) {
      return NextResponse.json({ error: qe.message, code: qe.code }, { status: qe.status || 402 });
    }
    const { fileName, templateKey, customTemplate, userTemplateId } = await req.json();

    if (!fileName?.trim()) {
      return NextResponse.json({ error: "fileName is required" }, { status: 400 });
    }

    // Resolve which template to seed the first sheet with.
    let template;
    if (templateKey && BUILTIN_BY_KEY[templateKey]) {
      template = BUILTIN_BY_KEY[templateKey];
    } else if (userTemplateId) {
      const ut = await prisma.template.findFirst({
        where: { id: userTemplateId, userId: user.id },
      });
      if (!ut) return NextResponse.json({ error: "Template not found" }, { status: 404 });
      template = { name: ut.name, fields: ut.fields, key: null };
    } else if (customTemplate?.fields?.length) {
      template = { name: customTemplate.name || "Sheet 1", fields: customTemplate.fields, key: null };
    } else {
      // No template — start with a single text column and let the user customize
      template = {
        name: "Sheet 1",
        fields: [{ name: "Column 1", type: "text" }],
        key: null,
      };
    }

    // Normalize field IDs (we use names as keys, but ensure they're unique within the sheet)
    const fields = normalizeFields(template.fields);

    const file = await prisma.file.create({
      data: {
        userId: user.id,
        filename: fileName.trim(),
        source: "TEMPLATE",
        sheets: {
          create: [{
            name: template.name || "Sheet 1",
            position: 0,
            templateKey: template.key || null,
            templateName: template.name || null,
            fields,
            rows: [],
          }],
        },
      },
      include: { sheets: { orderBy: { position: "asc" } } },
    });

    await prisma.usageLog.create({
      data: {
        userId: user.id,
        event: "file_created_from_template",
        meta: { fileId: file.id, templateKey: template.key || "custom" },
      },
    });

    return NextResponse.json({ file });
  } catch (err) {
    if (err.status === 401) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    console.error("[/api/files/from-template]", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function normalizeFields(fields) {
  const seen = new Set();
  return fields.map((f, i) => {
    let name = f.name?.trim() || `Column ${i + 1}`;
    let n = 2;
    let final = name;
    while (seen.has(final.toLowerCase())) final = `${name} (${n++})`;
    seen.add(final.toLowerCase());
    return {
      ...f,
      name: final,
      type: f.type || "text",
    };
  });
}
